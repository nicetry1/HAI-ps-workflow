// HAI Batch Processor for Photoshop Workflow -- compatible with Photoshop 2025/2026
// For use in Healing Arts Initiative CLIR Digitization Grant Project @ American Folk Art Museum
// Includes batch chunking to prevent memory overload on large sessions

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
    var preservationPath = Folder("~/Pictures/HAI_WorkingFiles/Processed/Preservation").fsName + "/";
    var accessPath = Folder("~/Pictures/HAI_WorkingFiles/Processed/Access").fsName + "/";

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

    // Batch chunking configuration - process files in smaller groups to manage memory
    var chunkSize = 10; // Number of files to process before clearing memory
    var totalFiles = fileList.length;
    var totalChunks = Math.ceil(totalFiles / chunkSize);

    var letter = "a";
    var processedCount = 0;
    var startTime = new Date();

    // Confirm before starting
    alert("Starting batch processing:\n" +
          totalFiles + " files in " + totalChunks + " chunk(s) of up to " + chunkSize + " files each.\n\n" +
          "Memory will be cleared between chunks to prevent overload.");

    // Process files in chunks
    for (var chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
        var chunkStart = chunkIndex * chunkSize;
        var chunkEnd = Math.min(chunkStart + chunkSize, totalFiles);

        // Process each file in the current chunk
        for (var i = chunkStart; i < chunkEnd; i++) {
            var file = fileList[i];

            try {
                var doc = app.open(file);

                // Step 1: Resize to 4500px along the longest edge
                resizeImageToLongEdge4500(doc);

                // Flatten to reduce memory before saving
                doc.flatten();

                // Step 2: Save file as a TIFF
                var baseName = generateFilename(userInputName, counter, letter);
                saveAsTiff(doc, preservationPath + baseName + ".tif");

                // Step 3: Create a JPEG at 300ppi with half the pixels
                var accessDoc = doc.duplicate();

                var accessWidth = doc.width.as("px") / 2;
                var accessHeight = doc.height.as("px") / 2;

                accessDoc.resizeImage(UnitValue(accessWidth, "px"), UnitValue(accessHeight, "px"), 300, ResampleMethod.BICUBIC);
                exportAsJpeg(accessDoc, accessPath + baseName + ".jpg", 7);

                // Close access doc and release reference
                accessDoc.close(SaveOptions.DONOTSAVECHANGES);
                accessDoc = null;

                // Step 4: Close original without saving and release reference
                doc.close(SaveOptions.DONOTSAVECHANGES);
                doc = null;

                // Step 5: Update file naming with recto/verso letter labels
                if (letter === "a") {
                    letter = "b";
                } else {
                    letter = "a";
                    counter++;
                }

                processedCount++;

            } catch (e) {
                alert("Error processing file: " + file.name + "\n" + e.message);
                // Try to close any open documents on error
                try {
                    while (app.documents.length > 0) {
                        app.activeDocument.close(SaveOptions.DONOTSAVECHANGES);
                    }
                } catch (closeErr) {}
            }
        }

        // Clear memory between chunks (but not after the last one)
        if (chunkIndex < totalChunks - 1) {
            clearMemoryBetweenChunks();
        }
    }

    // Final stats
    var elapsed = (new Date() - startTime) / 1000;
    var mins = Math.floor(elapsed / 60);
    var secs = Math.round(elapsed % 60);

    alert("Batch processing complete!\n\n" +
          "Processed " + processedCount + " of " + totalFiles + " files.\n" +
          "Time elapsed: " + mins + "m " + secs + "s\n\n" +
          "TIFFs saved to: " + preservationPath + "\n" +
          "JPEGs saved to: " + accessPath);
}


// Helpers

// Clear Photoshop memory between chunks
function clearMemoryBetweenChunks() {
    try {
        // Close any remaining open documents (safety check)
        while (app.documents.length > 0) {
            app.activeDocument.close(SaveOptions.DONOTSAVECHANGES);
        }

        // Purge all caches - using correct Photoshop DOM syntax
        app.purge(PurgeTarget.ALLCACHES);

        // Brief pause to let Photoshop release memory
        $.sleep(500);

    } catch (e) {
        // Continue silently on cleanup errors
    }
}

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
    return "HAI_" + userInputName + "_A0068-" + padNumber(counter, 5) + letter;
}

// Pad numbers with leading zeros
function padNumber(num, size) {
    var s = num + "";
    while (s.length < size) s = "0" + s;
    return s;
}


// Run script :~)

main();