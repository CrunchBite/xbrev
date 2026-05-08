document.addEventListener("DOMContentLoaded", () => {
    const serialNumberInput = document.getElementById("serialNumber");
    const resultDiv = document.getElementById("result");
    const identifyBtn = document.getElementById("identifyBtn");
    const changelogBtn = document.getElementById("changelogBtn");
    const changelogContent = document.getElementById("changelogContent");

    // Check if URL contains a serial number in the fragment
    function checkURLForSerial() {
        const urlHash = window.location.hash; // Get the part after #
        
        // Check if the hash contains the "serial:" keyword
        if (urlHash.startsWith("#serial:")) {
            let serialNumber = urlHash.split(":")[1]; // Extract the serial number

            if (serialNumber) {
                // Decode any URL encoding
                serialNumber = decodeURIComponent(serialNumber);

                // Automatically add a space if the serial number is entered without one
                if (serialNumber.length === 12 && !serialNumber.includes(" ")) {
                    serialNumber = serialNumber.slice(0, 7) + " " + serialNumber.slice(7);
                }

                // Populate the serial number input field
                serialNumberInput.value = serialNumber;

                // Trigger the identification process
                handleIdentifyClick(); // Automatically run identification
            }
        }
    }

    // Call the function to check URL on page load
    checkURLForSerial();

    // Debounce click event to prevent repeated rapid triggering
    identifyBtn.addEventListener("click", debounce(handleIdentifyClick, 300, true));
    changelogBtn.addEventListener("click", handleChangelogToggle);
  
    function handleIdentifyClick() {
        let serial = serialNumberInput.value.trim();
        
        // Automatically format the serial number if missing a space
        if (serial.length === 12 && !serial.includes(" ")) {
            serial = serial.slice(0, 7) + " " + serial.slice(7);
            serialNumberInput.value = serial; // Update input field
        }

        if (!validateAndDisplayError(serial)) {
            return;
        }

        // Update the URL with the serial number (without spaces)
        updateURLWithSerial(serial.replace(/\s+/g, ''));

        const parsedData = parseSerialNumber(serial);
        const revisionInfo = determineRevision(parsedData);
        displayResult(resultDiv, revisionInfo);
    }
  
    function handleChangelogToggle() {
        changelogContent.style.display = changelogContent.style.display === "none" ? "block" : "none";
    }
  
    function validateAndDisplayError(serial) {
        resultDiv.style.display = "none";
        resultDiv.innerHTML = "";
    
        if (!validateSerialNumber(serial)) {
            displayError(resultDiv, "Please enter a valid serial number in the format: 7 digits, space, 5 digits (e.g., 5054194 40705).");
            return false;
        }
        return true;
    }
  
    function validateSerialNumber(serial) {
        const serialRegex = /^\d{7}\s\d{5}$/;
        return serialRegex.test(serial);
    }
  
    function parseSerialNumber(serial) {
        const [firstPart, secondPart] = serial.split(" ");
        
        if (!firstPart || !secondPart) {
            return null;
        }
        
        const productionLineCode = firstPart.charAt(0);
        const numberProducedCode = parseInt(firstPart.substring(1), 10);
        const yearCode = parseInt(secondPart.charAt(0), 10);
        const weekCode = parseInt(secondPart.substring(1, 3), 10);
        const factoryCode = parseInt(secondPart.substring(3, 5), 10);
    
        if ([numberProducedCode, yearCode, weekCode, factoryCode].some(isNaN)) {
            return null;
        }
    
        return {
            productionLineCode,
            numberProducedCode,
            yearCode,
            weekCode,
            factoryCode,
        };
    }
  
    function debounce(func, delay, immediate = false) {
        let timer;
        return function (...args) {
            const context = this;
            const callNow = immediate && !timer;
            clearTimeout(timer);
            timer = setTimeout(() => {
                timer = null;
                if (!immediate) {
                    func.apply(context, args);
                }
            }, delay);
        
            if (callNow) {
                func.apply(context, args);
            }
        };
    }
  
    function displayError(resultDiv, message) {
        resultDiv.innerHTML = `<div class="alert alert-danger" role="alert">${sanitizeHTML(message)}</div>`;
        resultDiv.style.display = "block";
    }
  
    function displayResult(resultDiv, data) {
        if (data.error) {
            displayError(resultDiv, data.message);
            return;
        }
    
        // Extract the raw video encoder and RAM type (without icons)
        const rawVideoEncoder = data.videoEncoder.split(" ")[0];
        const rawRamType = data.ramType.split(" ")[0];
        
        let ramTypeLink = "";
        if (rawRamType === "Hynix") {
            ramTypeLink = "/schematics/ram/HY5DU283222AQ-5.PDF";
        } else if (rawRamType === "Samsung") {
            ramTypeLink = "/schematics/ram/K4D263238M-QC50.pdf";
        }
        
        let videoEncoderLink = "";
        if (rawVideoEncoder === "Conexant") {
            videoEncoderLink = "/schematics/videoencoder/CX25870.PDF";
        } else if (rawVideoEncoder === "Focus") {
            videoEncoderLink = "/schematics/videoencoder/fs454.pdf";
        }
        
        let warningMessage = "";
        if (data.warning) {
            warningMessage = `<div class="alert alert-warning" role="alert"><strong>Warning: </strong>${sanitizeHTML(data.warning)}</div>`;
        }
    
        resultDiv.innerHTML = `
        ${warningMessage}
        <div class="result-card" id="technicalData">
            <h5>Technical Data</h5>
            <p><strong>Motherboard Type:</strong> ${sanitizeHTML(data.boardType)}</p>
            <p><strong>PCB Revision:</strong> ${sanitizeHTML(data.pcbDisplay)} <em>(Community Alias: ${sanitizeHTML(data.revision)})</em></p>
            <p><strong>PSU Type:</strong> ${sanitizeHTML(data.psuType)}</p>
            <p><strong>RAM Type:</strong> <a href="${sanitizeHTML(ramTypeLink)}" target="_blank">${sanitizeHTML(data.ramType)}</a></p>
            <p><strong>TSOP Size:</strong> ${sanitizeHTML(data.tsopInfo)}</p> 
            <p><strong>LPC Status:</strong> ${sanitizeHTML(data.lpcStatus)}</p> 
            <p><strong>GPU Revision:</strong> ${sanitizeHTML(data.gpuRevision)}</p>
            <p><strong>Video Encoder:</strong> ${videoEncoderLink ? `<a href="${sanitizeHTML(videoEncoderLink)}" target="_blank">${sanitizeHTML(data.videoEncoder)}</a>` : sanitizeHTML(data.videoEncoder)}</p>
            <p><strong>MCPX Version:</strong> ${sanitizeHTML(data.mcpxVersion)}</p>
            <p><strong>Kernel Version(s):</strong> ${sanitizeHTML(data.kernelVersion)}</p>
            <button class="btn btn-secondary mt-3" id="copyTechnicalDataBtn">Copy Technical Data</button>
        </div>
        <div class="result-card" id="manufactureInfo">
            <h5>Manufacture Information</h5>
            <p><strong>Factory Location:</strong> ${sanitizeHTML(data.factoryLocation)}</p>
            <p><strong>Production Line:</strong> ${sanitizeHTML(data.productionLine)}</p>
            <p><strong>Production Year:</strong> ${sanitizeHTML(data.productionYear)}</p>
            <p><strong>Production Week:</strong> ${sanitizeHTML(data.weekCode)}</p>
            <p><strong>Production Number:</strong> ${sanitizeHTML(data.productionNumber)}</p>
            <button class="btn btn-secondary mt-3" id="copyManufactureInfoBtn">Copy Manufacture Information</button>
        </div>
        <div class="alert alert-info mt-3" role="alert">
            <strong>Important Disclaimer:</strong><br>
            The data used to identify your console revision and hardware comes from publicly available wikis and databases, which can occasionally be inaccurate. While we do our best to correct most errors on the backend, discrepancies may still occur. If you encounter incorrect information, please contact us using the details below. We appreciate your understanding.
        </div>`;
        resultDiv.style.display = "block";
        
        document.getElementById("copyTechnicalDataBtn").addEventListener("click", () => copyToClipboard("technicalData"));
        document.getElementById("copyManufactureInfoBtn").addEventListener("click", () => copyToClipboard("manufactureInfo"));
    }
    
    

    function sanitizeHTML(str) {
        return DOMPurify.sanitize(str);
    }
  
    function copyToClipboard(elementId) {
        const element = document.getElementById(elementId);
        let textToCopy = "";
    
        element.querySelectorAll("p").forEach(paragraph => {
            let clonedParagraph = paragraph.cloneNode(true); // Clone the paragraph
            // Remove any spans (icons) and unwanted elements
            clonedParagraph.querySelectorAll("span").forEach(span => span.remove());
            
            let paragraphText = clonedParagraph.innerText.trim();
            textToCopy += paragraphText + "\n";
        });
    
        // Add the current URL at the end
        const currentUrl = window.location.href;
        textToCopy += `More Details: ${currentUrl}`;
    
        navigator.clipboard.writeText(textToCopy.trim())
            .then(() => {
                displayCopyNotification("success", "Copied successfully!");
            })
            .catch((err) => {
                console.error("Copy failed", err);
                displayCopyNotification("danger", "Failed to copy text. Please try again.");
            });
    }
    
    function displayCopyNotification(type, message) {
        const notification = document.createElement("div");
        notification.className = `alert alert-${type} fade show copy-alert`;
        notification.role = "alert";
        notification.innerText = message;
        document.body.appendChild(notification);
    
        setTimeout(() => {
            notification.classList.add("fade-out");
            setTimeout(() => {
                notification.remove();
            }, 500);
        }, 2000);
    }    

    function updateURLWithSerial(serial) {
        // Remove spaces from serial number before updating the URL
        const cleanedSerial = serial.replace(/\s+/g, '');
        const newHash = `#serial:${encodeURIComponent(cleanedSerial)}`;
        history.replaceState(null, null, newHash);
    }

    function determineRevision(data) {
        const { productionLineCode, numberProducedCode, yearCode, weekCode, factoryCode } = data;
        const productionYear = 2000 + yearCode;
        
        if (weekCode < 1 || weekCode > 53) {
            return { error: true, message: "Invalid production week detected." };
        }
        
        let revisionInfo = {
            revision: "Unknown or not listed.",
            pcbRevision: "Unknown",
            factoryLocation: getFactoryLocation(factoryCode),
            kernelVersion: "Unknown",
            productionYear,
            weekCode,
            productionLine: `Production Line ${productionLineCode}`,
            productionNumber: numberProducedCode,
            gpuRevision: "Unknown",
            psuType: "Unknown",
            videoEncoder: "Unknown",
            boardType: "Unknown",
            warning: "", // Add a property for the warning
            error: false,
            mcpxVersion: "Unknown",
            tsopInfo: "Unknown",
            lpcStatus: "Unknown"
        };
    
        // Warning for consoles manufactured after November 2004
        if (productionYear > 2004 || (productionYear === 2004 && weekCode > 44)) {
            revisionInfo.warning = "We believe that manufacturers started using surplus stock in the manufacturing process around this time. Therefore, we can't accurately determine your revision based off of serial number alone. It's recommended that you conduct more research to determine which revision you have.";
        }
    
        // Existing warnings for other edge cases
        if (factoryCode === 2 && productionYear === 2002 && weekCode >= 31 && weekCode <= 49) {
            revisionInfo.warning = "Your console falls into a transitional period. During this time, Mexico still produced both 1.0 and 1.1 consoles. The best way to determine your revision is to open the console and check manually.";
        }
        
        determinePCBRevision(revisionInfo, productionYear, weekCode);
        determineVideoEncoder(revisionInfo, productionYear, weekCode);
        determinePSUType(revisionInfo);
        determineRamType(revisionInfo);
        determineMCPXVersion(revisionInfo);
        determineTSOPStatus(revisionInfo);
        determineLPCStatus(revisionInfo);
        
        if (["1.0", "1.1"].includes(revisionInfo.revision)) {
            revisionInfo.boardType = "Launch";
        } else if (["1.2", "1.3", "1.4"].includes(revisionInfo.revision)) {
            revisionInfo.boardType = "Xblade";
        } else if (["1.6", "1.6b"].includes(revisionInfo.revision)) {
            revisionInfo.boardType = "Tuscany";
        }
        
        return revisionInfo;
    }

  
    function determinePCBRevision(revisionInfo, productionYear, weekCode, factoryCode) {
        // Handle Revision 1.0 (January 2001 - July 2002)
        if (productionYear === 2001 || (productionYear === 2002 && weekCode <= 31)) {
            revisionInfo.revision = "1.0";
            revisionInfo.pcbRevision = "009";
            revisionInfo.pcbDisplay = "A38727-009";
            revisionInfo.kernelVersion = "3944, 4034, 4036, 4627";
        }
    
        // Handle Revision 1.1 (August 2002 - January 2003)
        else if (productionYear === 2002 && weekCode > 31 && weekCode <= 52) {
            revisionInfo.revision = "1.1";
            revisionInfo.pcbRevision = "009";
            revisionInfo.pcbDisplay = "A38727-009";
            revisionInfo.kernelVersion = "4817, 4972";
        }
    
        // Handle Revision 1.2 (February 2003 - March 2003)
        else if (productionYear === 2003 && weekCode >= 1 && weekCode <= 13) {
            revisionInfo.revision = "1.2";
            revisionInfo.pcbRevision = "012";
            revisionInfo.pcbDisplay = "A38727-012";
            revisionInfo.kernelVersion = "5101, 5530, 5713";
        }
    
        // Handle Revision 1.3 (April 2003 - July 2003)
        else if (productionYear === 2003 && weekCode >= 14 && weekCode <= 31) { // Weeks 14-31
            revisionInfo.revision = "1.3";
            revisionInfo.pcbRevision = "012";
            revisionInfo.pcbDisplay = "A38727-012";
            revisionInfo.kernelVersion = "5101, 5530, 5713";
        }
    
        // Handle Revision 1.4 (August 2003 - March 2004)
        else if (productionYear === 2003 && weekCode > 31) { // Start of August
            revisionInfo.revision = "1.4";
            revisionInfo.pcbRevision = "012";
            revisionInfo.pcbDisplay = "A38727-012";
            revisionInfo.kernelVersion = "5101, 5530, 5713";
        } else if (productionYear === 2004 && weekCode <= 13) { // Until April 2004
            revisionInfo.revision = "1.4";
            revisionInfo.pcbRevision = "012";
            revisionInfo.pcbDisplay = "A38727-012";
            revisionInfo.kernelVersion = "5101, 5530, 5713";
        }
    
        // Handle Revision 1.6 (April 2004 - September 2004)
        else if (productionYear === 2004 && weekCode > 13 && weekCode <= 37) {
            revisionInfo.revision = "1.6";
            revisionInfo.pcbRevision = "121";
            revisionInfo.pcbDisplay = "X01063-121";
            revisionInfo.kernelVersion = "5838";
        }
    
        // Handle Revision 1.6b (September 2004 - August 2005)
        else if (productionYear === 2005 || (productionYear === 2004 && weekCode > 37)) {
            revisionInfo.revision = "1.6b";
            revisionInfo.pcbRevision = "121";
            revisionInfo.pcbDisplay = "X01063-121";
            revisionInfo.kernelVersion = "5838";
        }
    }
    
   
    function determineMCPXVersion(revisionInfo) {
        if (revisionInfo.revision === "1.0") {
            revisionInfo.mcpxVersion = "1.0";
        } else {
            revisionInfo.mcpxVersion = "1.1";
        }
    }
    
    function determineTSOPStatus(revisionInfo) {
        if (revisionInfo.revision === "1.0" || revisionInfo.revision === "1.1") {
            revisionInfo.tsopInfo = `1MB <span class="info-icon" title="It's possible to use software to mod this console.">&#9432;</span>`;
        } else if (["1.2", "1.3", "1.4"].includes(revisionInfo.revision)) {
            revisionInfo.tsopInfo = `256KB <span class="info-icon" title="It's possible to use software to mod this console.">&#9432;</span>`;
        } else if (["1.6", "1.6b"].includes(revisionInfo.revision)) {
            revisionInfo.tsopInfo = `None <span class="info-icon" title="It's impossible to use software to mod this console.">&#9432;</span>`;
        }
    }
    
    function determineLPCStatus(revisionInfo) {
        if (revisionInfo.revision === "1.0" || revisionInfo.revision === "1.1" || revisionInfo.revision === "1.2") {
            revisionInfo.lpcStatus = "Intact";
        } else if (["1.3", "1.4"].includes(revisionInfo.revision)) {
            revisionInfo.lpcStatus = "No L-FRAME";
        } else if (["1.6", "1.6b"].includes(revisionInfo.revision)) {
            revisionInfo.lpcStatus = "Requires Rebuild";
        }
    }
  
    function determineVideoEncoder(revisionInfo, productionYear, weekCode) {
        if (["1.0", "1.1", "1.2", "1.3"].includes(revisionInfo.revision)) {
            revisionInfo.videoEncoder = "Conexant CX25871-14";
            revisionInfo.gpuRevision = `XGPU S <span class="info-icon" title="Currently, there are no identified differences between the XGPU and XGPU S revisions.">&#9432;</span>`;
            revisionInfo.psuType = `AT <span class="info-icon" title="These connectors feature custom pin configurations.">&#9432;</span>`;
        } else if (revisionInfo.revision === "1.4") {
            revisionInfo.videoEncoder = "Focus FS454";
            revisionInfo.gpuRevision = `XGPU S <span class="info-icon" title="Currently, there are no identified differences between the XGPU and XGPU S revisions.">&#9432;</span>`;
            revisionInfo.psuType = `ATX <span class="info-icon" title="These connectors feature custom pin configurations.">&#9432;</span>`;
        } else if (["1.6", "1.6b"].includes(revisionInfo.revision)) {
            revisionInfo.videoEncoder = "Xcalibur";
            revisionInfo.gpuRevision = `XGPU-B <span class="info-icon" title="The XGPU-B underwent a die shrink from 150nm to 130nm, resulting in a core voltage reduction from 1.5V to 1.375V. This change decreases power consumption and, in turn, reduces heat generation. XGPU-B does not seem to be compatible with older kernels.">&#9432;</span>`;
            revisionInfo.psuType = `ATX <span class="info-icon" title="These connectors feature custom pin configurations.">&#9432;</span>`;
        }
    }    
  
    function determinePSUType(revisionInfo) {
        if (revisionInfo.pcbRevision === "009") {
            revisionInfo.psuType = `AT <span class="info-icon" title="These connectors feature custom pin configurations.">&#9432;</span>`;
        } else if (revisionInfo.pcbRevision === "012" || revisionInfo.pcbRevision === "121") {
            revisionInfo.psuType = `ATX <span class="info-icon" title="These connectors feature custom pin configurations.">&#9432;</span>`;
        }
    }

    function determineRamType(revisionInfo) {
        if (revisionInfo.revision === "1.6b") {
            revisionInfo.ramType = "Hynix HY5DU283222AQ"; // Hynix RAM for 1.6b
        } else if (revisionInfo.revision === "1.6") {
            revisionInfo.ramType = "Samsung K4D263238"; // Samsung RAM for 1.6
        } else {
            revisionInfo.ramType = "Samsung K4D263238"; // Default RAM type for other revisions
        }
    }
    

    function getFactoryLocation(factoryCode) {
        const factoryLocations = {
            2: "Mexico",
            3: "Hungary",
            5: "China",
            6: "Taiwan"
        };
      
        return factoryLocations[factoryCode] || "Unknown location";
    }
});