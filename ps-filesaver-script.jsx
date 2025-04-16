// Photoshop JavaScript for batch processing images
// Requirements: Adobe Photoshop 2025

#target photoshop

// Main function
function main() {
    // Set the source folder path - USER MUST UPDATE THIS
    var sourceFolderPath = "/SETPATH/"; // Replace with actual path
    
    // Set output paths
    var preservationPath = "~/Pictures/HAI_WorkingFiles/Processed/Preservation/";
    var accessPath = "~/Pictures/HAI_WorkingFiles/Processed/Access/";
    
    // Create output folders if they don't exist
    createFolder(preservationPath);
    createFolder(accessPath);
    
    // Get all files in source folder
    var sourceFolder = new Folder(sourceFolderPath);
    var fileList = sourceFolder.getFiles();
    
    // Initialize counter for sequential filenames
    var counter = 86; // Starting at 86 as per your example
    var letter = "a";
    
    // Process each file
    for (var i = 0; i < fileList.length; i++) {
        var file = fileList[i];
        
        // Skip if it's a directory
        if (file instanceof Folder) continue;
        
        // Open the file
        try {
            var doc = app.open(file);
            
            // 1. Apply Lens Correction Filter
            applyLensCorrection(doc);
            
            // 2. Resize image to 600ppi with long edge 4500px
            resizeImage(doc, 600, 4500);
            
            // 3. Save as TIFF to Preservation path
            var baseName = generateFilename(counter, letter);
            saveAsTiff(doc, preservationPath + baseName + ".tif");
            
            // 4. Resize to 300ppi (short edge will adjust proportionally)
            resizeImage(doc, 300);
            
            // 5. Export as JPEG to Access path
            exportAsJpeg(doc, accessPath + baseName + ".jpg", 7);
            
            // Close the document without saving
            doc.close(SaveOptions.DONOTSAVECHANGES);
            
            // Update counter for next filename
            if (letter === "a") {
                letter = "b";
            } else {
                letter = "a";
                counter++;
            }
            
        } catch (e) {
            alert("Error processing file: " + file.name + "\n" + e.message);
        }
    }
    
    alert("Batch processing complete! Processed " + fileList.length + " files.");
}

// Apply Lens Correction Filter with specified settings
function applyLensCorrection(doc) {
    var desc = new ActionDescriptor();
    var desc2 = new ActionDescriptor();
    
    // Set camera make
    desc2.putString( app.charIDToTypeID("CmMk"), "Canon" );
    
    // Set camera model
    desc2.putString( app.charIDToTypeID("CmMl"), "Canon 5D Mark IV" );
    
    // Set lens model
    desc2.putString( app.charIDToTypeID("LnMl"), "24-105mm" );
    
    // Create the filter
    desc.putObject( app.charIDToTypeID("Nw  "), app.charIDToTypeID("LnsC"), desc2 );
    executeAction( app.charIDToTypeID("LnsC"), desc, DialogModes.NO );
}

// Resize image with specified PPI and long edge size
function resizeImage(doc, ppi, longEdgeSize) {
    // Get current dimensions
    var width = doc.width.as("px");
    var height = doc.height.as("px");
    
    // Calculate new dimensions if longEdgeSize is provided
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
    
    // Resize the image
    doc.resizeImage(
        UnitValue(newWidth, "px"), 
        UnitValue(newHeight, "px"), 
        UnitValue(ppi, "ppi"), 
        ResampleMethod.BICUBICSHARPER
    );
}

// Save document as TIFF
function saveAsTiff(doc, filePath) {
    var tiffSaveOptions = new TiffSaveOptions();
    tiffSaveOptions.embedColorProfile = true;
    tiffSaveOptions.layers = false;
    tiffSaveOptions.transparency = true;
    
    var saveFile = new File(filePath);
    doc.saveAs(saveFile, tiffSaveOptions, true, Extension.LOWERCASE);
}

// Export document as JPEG
function exportAsJpeg(doc, filePath, quality) {
    var jpegSaveOptions = new JPEGSaveOptions();
    jpegSaveOptions.embedColorProfile = true;
    jpegSaveOptions.formatOptions = FormatOptions.STANDARDBASELINE;
    jpegSaveOptions.matte = MatteType.NONE;
    jpegSaveOptions.quality = quality;
    
    var saveFile = new File(filePath);
    doc.saveAs(saveFile, jpegSaveOptions, true, Extension.LOWERCASE);
}

// Generate sequential filename
function generateFilename(counter, letter) {
    return "HAI_ArtistName_A0068_" + padNumber(counter, 5) + letter;
}

// Pad number with leading zeros
function padNumber(num, size) {
    var s = num + "";
    while (s.length < size) s = "0" + s;
    return s;
}

// Create folder if it doesn't exist
function createFolder(folderPath) {
    var folder = new Folder(folderPath);
    if (!folder.exists) {
        folder.create();
    }
}

// Run the script
main();