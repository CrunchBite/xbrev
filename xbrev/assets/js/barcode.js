document.getElementById('identifyBarcodeBtn').addEventListener('click', function () {
    // Dynamically create modal content when "Identify Barcode" button is clicked
    const modalContent = `
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title" id="barcodeModalLabel">Choose Barcode Action</h5>
                    <button type="button" class="close" data-dismiss="modal" aria-label="Close">
                        <span aria-hidden="true">&times;</span>
                    </button>
                </div>
                <div class="modal-body">
                    <div id="barcodeError" class="alert alert-danger d-none" role="alert"></div> <!-- Error message box -->
                    <p>Would you like to scan the barcode or upload an image of the barcode?</p>
                    <button id="modalScanBtn" class="btn btn-primary btn-block mb-2" disabled>Scan Barcode (Mobile only)</button>
                    <input type="file" id="barcodeImageUpload" class="form-control-file d-none" accept="image/*">
                    <button id="modalUploadBtn" class="btn btn-secondary btn-block">Upload Barcode Image</button>
                </div>
            </div>
        </div>
    `;

    // Insert modal content into the DOM
    document.getElementById('barcodeModal').innerHTML = modalContent;

    // Show the modal
    $('#barcodeModal').modal('show');

    // Mobile detection for enabling/disabling Scan Barcode
    if (/Mobi|Android|iPhone/i.test(navigator.userAgent)) {
        document.getElementById('modalScanBtn').disabled = false;  // Enable Scan Barcode on mobile
        document.getElementById('modalScanBtn').addEventListener('click', function () {
            const codeReader = new ZXing.BrowserMultiFormatReader();
            const videoContainer = document.getElementById('videoContainer');
            const videoElement = document.getElementById('video');

            // Set video element styles
            videoElement.style.width = '80%';
            videoElement.style.maxWidth = '600px';
            videoElement.style.height = 'auto';

            const constraints = {
                video: {
                    facingMode: 'environment',
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                }
            };

            videoContainer.style.display = 'flex';

            codeReader.decodeFromVideoDevice(null, videoElement, (result, err) => {
                if (result) {
                    document.getElementById('serialNumber').value = result.text;
                    codeReader.reset();
                    videoContainer.style.display = 'none';
                    document.getElementById('identifyBtn').click();
                    $('#barcodeModal').modal('hide');  // Close modal after scanning
                }
                if (err && !(err instanceof ZXing.NotFoundException)) {
                    console.error(err);
                }
            }, constraints);

            const closeBtn = document.getElementById('closeVideoBtn');
            closeBtn.removeEventListener('click', closeScanner);
            closeBtn.addEventListener('click', closeScanner);

            function closeScanner() {
                codeReader.reset();
                videoContainer.style.display = 'none';
            }
        });
    } else {
        document.getElementById('modalScanBtn').disabled = true;  // Disable Scan Barcode on desktop
        document.getElementById('modalScanBtn').title = 'Barcode scanning is disabled on desktop devices due to performance issues.';
    }

    // Handle "Upload Barcode" button click to automatically trigger file input and upload process
    document.getElementById('modalUploadBtn').addEventListener('click', function () {
        const fileInput = document.getElementById('barcodeImageUpload');
        fileInput.click();

        // Listen for file selection and process the file
        fileInput.addEventListener('change', function () {
            const file = fileInput.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function (event) {
                    const img = new Image();
                    img.src = event.target.result;

                    img.onload = function () {
                        const codeReader = new ZXing.BrowserMultiFormatReader();

                        // Decode barcode from the image
                        codeReader.decodeFromImage(img)
                            .then(result => {
                                document.getElementById('serialNumber').value = result.text;  // Populate serial number input
                                document.getElementById('identifyBtn').click();
                                $('#barcodeModal').modal('hide');
                            })
                            .catch(err => {
                                const errorBox = document.getElementById('barcodeError');
                                errorBox.innerHTML = 'No valid barcode detected in the uploaded image. Please try again with a clearer barcode.';
                                errorBox.classList.remove('d-none');  // Show the error message box
                                console.error('Error decoding barcode from image:', err);
                            });
                    };
                };

                reader.readAsDataURL(file);  // Read the image as a Data URL
            } else {
                alert('Please upload a barcode image.');
            }
        });
    });
});
