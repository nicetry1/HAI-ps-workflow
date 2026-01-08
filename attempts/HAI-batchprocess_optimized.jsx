#target photoshop

// HAI Image Processor - Minimal Memory Management Version
// Based on original script with only essential memory optimizations

// Main function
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
    var preservationPath = Folder("/Volumes/AFAM_HAI/HAI_ImageFiles/Processed/PreservationTest").fsName + "/";
    var accessPath = Folder("/Volumes/AFAM_HAI/HAI_ImageFiles/Processed/AccessTest").fsName + "/";

    // Create output folders if they don't exist (won't usually be needed)
    createFolder(preservationPath);
    createFolder(accessPath);

    // Get image files
    var fileList = sourceFolder.getFiles(function(f) {
        return f instanceof File && f.name.match(/\.(cr2)$/i);
    });

    if (fileList.length === 0) {
        alert("No supported image files found in the selected folder.");
        return;
    }

    // If fileList is greater than chunkSize value, chunk it into smaller batches to avoid memory overload
    var chunkSize = 5;  // Number of files per chunk
    
    // Adaptive chunk sizing based on file count
    if (fileList.length > 50) {
        chunkSize = 3; // Smaller chunks for very large batches
    } else if (fileList.length > 20) {
        chunkSize = 4; // Medium chunks for medium batches
    }
    
    var chunkedFileList = chunkFileList(fileList, chunkSize);

    var letter = "a";
    var processedCount = 0;
    var startTime = new Date();

    // Brief confirmation before starting
    alert("Starting processing of " + fileList.length + " files in " + chunkedFileList.length + " batches.\n\nProcessing will run automatically and complete when finished.");

    // Process each chunk sequentially
    for (var chunkIndex = 0; chunkIndex < chunkedFileList.length; chunkIndex++) {
        var chunk = chunkedFileList[chunkIndex];

        // Process each file in the current chunk
        for (var i = 0; i < chunk.length; i++) {
            var file = chunk[i];
        
            try {
                // Open the file - let Photoshop manage its own memory initially
                var doc = app.open(file);
        
                // Resize TIFF to 4500px along the longest edge
                resizeImageToLongEdge4500(doc);
                
                // Save file as a TIFF 
                var baseName = generateFilename(userInputName, counter, letter);
                saveAsTiff(doc, preservationPath + baseName + ".tif");
        
                // Create a JPEG at 300ppi with half the pixels
                var accessDoc = doc.duplicate();
        
                var accessWidth = doc.width.as("px") / 2;
                var accessHeight = doc.height.as("px") / 2;
        
                accessDoc.resizeImage(UnitValue(accessWidth, "px"), UnitValue(accessHeight, "px"), 300, ResampleMethod.BICUBIC);
                exportAsJpeg(accessDoc, accessPath + baseName + ".jpg", 7);
                
                // Clean up access document immediately
                accessDoc.close(SaveOptions.DONOTSAVECHANGES);
                accessDoc = null;
                    
                // Close original without saving 
                doc.close(SaveOptions.DONOTSAVECHANGES);
                doc = null;
        
                // Update file naming with recto/verso letter labels
                if (letter === "a") {
                    letter = "b";
                } else {
                    letter = "a";
                    counter++;
                }
        
                processedCount++;

                // Minimal cache clearing - only every 5 files
                if (processedCount % 5 === 0) {
                    // Single targeted purge instead of multiple purges
                    purge(PurgeTarget.UNDOCACHES);
                }
        
            } catch (e) {
                alert("Error processing file: " + file.name + "\n" + e.message);
                try {
                    // Try to close any open documents on error
                    while (app.documents.length > 0) {
                        app.activeDocument.close(SaveOptions.DONOTSAVECHANGES);
                    } 
                } catch(closeErr) {}
            }
        }
        
        // Between chunks: Close documents and do ONE light cleanup
        cleanupBetweenChunksMinimal();
    }
    
    // Final completion message
    var totalTime = (new Date() - startTime) / 1000;
    var minutes = Math.floor(totalTime / 60);
    var seconds = Math.round(totalTime % 60);
    
    alert("Batch processing complete!\n\n" +
          "Processed " + processedCount + " of " + fileList.length + " files\n" +
          "Total time: " + minutes + "m " + seconds + "s\n\n" +
          "Preservation TIFFs saved to:\n" + preservationPath + "\n\n" +
          "Access JPEGs saved to:\n" + accessPath);
}

// Helpers

// Chunk the file list into smaller arrays
function chunkFileList(fileList, chunkSize) {
    var chunked = [];
    for (var i = 0; i < fileList.length; i += chunkSize) {
        chunked.push(fileList.slice(i, i + chunkSize));
    }
    return chunked;
}

// Minimal cleanup between chunks - ONLY what's essential
function cleanupBetweenChunksMinimal() {
    try {
        // 1. Close any remaining documents - THIS IS THE MOST IMPORTANT STEP
        // Closing documents frees both RAM and scratch disk naturally
        while (app.documents.length > 0) {
            app.activeDocument.close(SaveOptions.DONOTSAVECHANGES);
        }
        
        // 2. Wait a moment for Photoshop to clean up internally
        // Shorter wait than before - just enough for disk writes to complete
        $.sleep(200);
        
        // 3. DO NOT call app.refresh() - it causes unnecessary re-initialization
        // DO NOT call multiple purge() functions - each one causes disk writes
        // DO NOT call $.gc() - it's ineffective in ExtendScript
        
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

// Run script
main();