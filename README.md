Hello reader!

This script should iterate over the camera raw files and their sidecar XML sequentially, exporting and resizing PNG and JPG files for each source file and saving to the present filepath, named sequentially according to the input filename conventions.

Currently, I'm trying to add a batch processing feature to avoid maxing out the computer memory without using a scratch disk. This should be possible but has not yet worked in multiple attempts.

HAI-batchprocess.jsx should be the original working script that doesnt have any kind of batching feature. 

Attempts are in the Attempts folder, "chunks" is my first attempt to add a "chunking" function with cache clearing after each "chunk" and "optimized" is an attempt produced by chatGPT that I think refactored the whole script. But looking at the dates for both files these might both be my attempts with chatGPT to fix the broken chunking function with the "optimized" script being the one that more heavily reorganized the script structure. Neither has worked, actually both end the script due to memory overload FASTER than just running the original with no breakout batching functiona and letting it go until completion. 

This should be simple I hope! I want it to break out the array in the source folder into smaller groups, process the groups sequentially, and clear the application memory after each breakout group is processed before moving onto the next group. 
