Hello reader!

This script should iterate over the camera raw files in the user-selected source folder and their sidecar XML sequentially, exporting and resizing PNG and JPG files for each source file and saving to the present filepath, named sequentially according to the user-input filename conventions.

Currently, I'm trying to add a batch processing feature to avoid maxing out the computer memory without using a scratch disk. This should be possible but has not yet worked in multiple attempts.

HAI-batchprocess.jsx should be the original working script that doesnt have any kind of batching feature. I think it makes sense to try to use this as the source for any attempts to add a new feature.

Previous attempts are in the "attempts" folder, "chunks" is my first attempt to add a "chunking" function with cache clearing after each "chunk" and "optimized" is an attempt produced by chatGPT that took a different stab at memory optimization. But looking at the dates for both files these might both be my attempts with chatGPT to fix the broken chunking function with the "optimized" script being just the later try. Neither has worked, actually both end the script due to memory overload FASTER than just running the original with no breakout batching function and letting it go until the memory is maxed out. 

This should be simple I hope! I want the script to break out the array in the source folder into smaller groups, process the groups sequentially, and clear the application memory after each breakout group is processed before moving onto the next group. But also maybe an AI model has a better solution of how to avoid memory usage issues that's different from this.
