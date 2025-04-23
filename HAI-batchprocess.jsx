// HAI Batch Processory for Photoshop Workflow -- compatible with Photoshop 2025
// For use in Healing Arts Initiative CLIR Digitization Grant Project @ American Folk Art Museum

#target photoshop

// Main
function main() {
    // User input prompt to select source folder
    var sourceFolder = Folder.selectDialog("Select the source folder with images to process (this should be a subfolder of edited Camera Raw files within your desired RAW session folder in the Pictures>HAI_WorkingFiles>RAW folder on your computer");
    if (!sourceFolder) {
        alert("No source folder selected. Exiting. Reopen script to try again.");
        return;
    }

    // User input prompt for starting ID number
    var userInputId = prompt("Enter the object # for the starting work (up to 5 digits):", "1");
    if (userInputId === null || !/^\d{1,5}$/.test(userInputId)) {
        alert("Invalid object number. Please enter a number between 0 and 99999.");
        return;
    }
    var counter = parseInt(userInputId);

    // User input prompt for artist name
    var userInputName = prompt("Enter the last name of the artist responsible for the works in this session for the file names. If multiple artists' works are present in session, select the generic string ArtistName to be replaced manually in bulk after export.","ArtistName")
    if (userInputName === null) {
        alert("No artist name entered. Exiting. Reopen script to try again.");
        return;
    }
    
    // Define output folders
    var preservationPath = Folder("~/Pictures/HAI_WorkingFiles/Processed/SamplePreservation").fsName + "/";
    var accessPath = Folder("~/Pictures/HAI_WorkingFiles/Processed/SampleAccess").fsName + "/";

    // Create output folders if they don't exist (won't usually be needed)
    createFolder(preservationPath);
    createFolder(accessPath);

    // Get image files
    var fileList = sourceFolder.getFiles(function(f) {
        return f instanceof File && f.name.match(/\.(jpg|jpeg|tif|tiff|psd|cr2|nef|arw|dng)$/i);
    });

    if (fileList.length === 0) {
        alert("No supported image files found in the selected folder.");
        return;
    }

    var letter = "a";
    var processedCount = 0;

    for (var i = 0; i < fileList.length; i++) {
        var file = fileList[i];
    
        try {
            var doc = app.open(file);
    
            // Step 1: Resizes TIFF to 4500px along the longest edge
            resizeImageToLongEdge4500(doc);
    
            // Step 2: Saves file as a TIFF 
            var baseName = generateFilename(userInputName, counter, letter);
            saveAsTiff(doc, preservationPath + baseName + ".tif");
    
            // Step 3: Creates a JPEG at 300ppi with half the pixels
            var accessDoc = doc.duplicate();
    
            var accessWidth = doc.width.as("px") / 2;
            var accessHeight = doc.height.as("px") / 2;
    
            accessDoc.resizeImage(UnitValue(accessWidth, "px"), UnitValue(accessHeight, "px"), 300, ResampleMethod.BICUBIC);
            exportAsJpeg(accessDoc, accessPath + baseName + ".jpg", 7);
            accessDoc.close(SaveOptions.DONOTSAVECHANGES);
    
            // Step 4: Closes original without saving 
            doc.close(SaveOptions.DONOTSAVECHANGES);
    
            // Step 5: Updates file naming with recto/verso letter labels
            if (letter === "a") {
                letter = "b";
            } else {
                letter = "a";
                counter++;
            }
    
            processedCount++;
    
        } catch (e) {
            alert("Error processing file: " + file.name + "\n" + e.message);
        }
    }
    

    alert("Batch processing complete! Processed " + processedCount + " files.");
}


// Helpers
// Resize image so the longest edge is 4500 pixels
function resizeImageToLongEdge4500(doc) {
    var targetLongEdge = 4500;
    var targetResolution = 600;

    var width = doc.width.as("px");
    var height = doc.height.as("px");
    var newWidth, newHeight;

    if (width > height) {
        var ratio = targetLongEdge / width;
        newWidth = targetLongEdge;
        newHeight = Math.round(height * ratio);
    } else {
        var ratio = targetLongEdge / height;
        newHeight = targetLongEdge;
        newWidth = Math.round(width * ratio);
    }

    doc.resizeImage(
        UnitValue(newWidth, "px"),
        UnitValue(newHeight, "px"),
        targetResolution,
        ResampleMethod.BICUBIC
    );
}


// Save document as TIFF
function saveAsTiff(doc, filePath) {
    var tiffOptions = new TiffSaveOptions();
    tiffOptions.embedColorProfile = true;
    tiffOptions.layers = false;
    tiffOptions.transparency = true;

    var saveFile = new File(filePath);
    doc.saveAs(saveFile, tiffOptions, true, Extension.LOWERCASE);
}

// Export document as JPEG
function exportAsJpeg(doc, filePath, quality) {
    var jpegOptions = new JPEGSaveOptions();
    jpegOptions.embedColorProfile = true;
    jpegOptions.formatOptions = FormatOptions.STANDARDBASELINE;
    jpegOptions.matte = MatteType.NONE;
    jpegOptions.quality = quality;

    var saveFile = new File(filePath);
    doc.saveAs(saveFile, jpegOptions, true, Extension.LOWERCASE);
}

// Create folder if not existing
function createFolder(folderPath) {
    var folder = new Folder(folderPath);
    if (!folder.exists) {
        folder.create();
    }
}

// Generate HAI project filename
function generateFilename(userInputName, counter, letter) {
    return "HAI_" + userInputName + "_A0068_" + padNumber(counter, 5) + letter;
}

// Pad numbers with leading zeros
function padNumber(num, size) {
    var s = num + "";
    while (s.length < size) s = "0" + s;
    return s;
}


// Run script :~)

main();