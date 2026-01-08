Hello reader!

This script should iterate over the camera raw files and their sidecar XML sequentially, exporting and resizing PNG and JPG files for each source file and saving to the present filepath, named sequentially according to the input filename conventions.

Currently, I'm trying to add a batch processing feature to avoid maxing out the computer memory without using a scratch disk. This should be possible but has not yet worked in multiple attempts.
Attempts are in the Attempts folder, 1 is my first attempt to add a "chunking" function with cache clearing after each "chunk" and 2 is an attempt produced by chatGPT. Neither has worked, actually both end the script due to memory overload FASTER than just running the original with no breakout batching functiona and letting it go until completion. 

This should be simple I hope! I want it to break out the array in the source folder into smaller groups, process the groups sequentially, and clear the application memory after each breakout group is processed before moving onto the next group. 
