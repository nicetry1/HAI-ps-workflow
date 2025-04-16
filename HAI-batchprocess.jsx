// HAI_BatchProcessor.jsx
// Photoshop JavaScript for batch processing images
// Compatible with Adobe Photoshop 2025
#target photoshop

// =========================
//         MAIN
// =========================
function main() {
    // Prompt user to select source folder
    var sourceFolder = Folder.selectDialog("Select the source folder with images to process");
    if (!sourceFolder) {
        alert("No source folder selected. Exiting.");
        return;
    }

    // Define output folders
    var preservationPath = Folder("~/Pictures/HAI_WorkingFiles/Processed/Preservation").fsName + "/";
    var accessPath = Folder("~/Pictures/HAI_WorkingFiles/Processed/Access").fsName + "/";

    // Create output folders if they don't exist
    createFolder(preservationPath);
    createFolder(accessPath);

    // Get all image files (filtering only usable types)
    var fileList = sourceFolder.getFiles(function(f) {
        return f instanceof File && f.name.match(/\.(jpg|jpeg|tif|tiff|psd)$/i);
    });

    if (fileList.length === 0) {
        alert("No supported image files found in the selected folder.");
        return;
    }

    var counter = 86;
    var letter = "a";
    var processedCount = 0;

    for (var i = 0; i < fileList.length; i++) {
        var file = fileList[i];

        try {
            var doc = app.open(file);

            // === Step 1: Lens Correction ===
            applyLensCorrection(doc); // Optional: Ensure an action named "LensCorrection" exists

            // === Step 2: Resize to 600ppi, long edge 4500px ===
            resizeImage(doc, 600, 4500);

            // === Step 3: Save as TIFF ===
            var baseName = generateFilename(counter, letter);
            saveAsTiff(doc, preservationPath + baseName + ".tif");

            // === Step 4: Resize to 300ppi for JPEG (duplicate first to preserve TIFF version) ===
            var accessDoc = doc.duplicate();
            resizeImage(accessDoc, 300);
            exportAsJpeg(accessDoc, accessPath + baseName + ".jpg", 7);
            accessDoc.close(SaveOptions.DONOTSAVECHANGES);

            // === Step 5: Close original without saving ===
            doc.close(SaveOptions.DONOTSAVECHANGES);

            // Update naming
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

// =========================
//     HELPER FUNCTIONS
// =========================

// Apply Lens Correction - Optional: assumes user has a custom action saved
function applyLensCorrection(doc) {
    try {
        app.doAction("LensCorrection", "Default"); // You must create this action in Photoshop
    } catch (e) {
        alert("Lens correction action not found. Skipping lens correction.\n" + e.message);
    }
}

// Resize image with optional long edge size
function resizeImage(doc, ppi, longEdgeSize) {
    var width = doc.width.value;
    var height = doc.height.value;
    var newWidth = width;
    var newHeight = height;

    if (longEdgeSize) {
        if (width > height) {
            var ratio = longEdgeSize / width;
            newWidth = longEdgeSize;
            newHeight = Math.round(height * ratio);
        } else {
            var ratio = longEdgeSize / height;
            newHeight = longEdgeSize;
            newWidth = Math.round(width * ratio);
        }
    }

    doc.resizeImage(
        UnitValue(newWidth, "px"),
        UnitValue(newHeight, "px"),
        UnitValue(ppi, "ppi"),
        ResampleMethod.BICUBICSHARPER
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

// Generate HAI-style filename
function generateFilename(counter, letter) {
    return "HAI_ArtistName_A0068_" + padNumber(counter, 5) + letter;
}

// Pad numbers with leading zeros
function padNumber(num, size) {
    var s = num + "";
    while (s.length < size) s = "0" + s;
    return s;
}

// =========================
//      RUN THE SCRIPT
// =========================
main();
