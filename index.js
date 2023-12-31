const { promisify } = require('util');
const { readFile, readdir, writeFile } = require('fs');
const convert = require('heic-convert');

const readDirAsync = promisify(readdir);
const readFileAsync = promisify(readFile);
const writeFileAsync = promisify(writeFile);

const heicImagesPath = './src';
const desiredFormat = 'JPEG';

const uint8ArrayUtf8ByteString = (array, start, end) => {
    return String.fromCharCode(...array.slice(start, end));
};
  
const isHeic = (buffer) => {
    const brandMajor = uint8ArrayUtf8ByteString(buffer, 8, 12).replace('\0', ' ').trim();
  
    switch (brandMajor.toLowerCase()) {
      case 'mif1':
      case 'msf1':
      case 'heic':
      case 'heix':
      case 'hevc':
      case 'hevx':
        return true; // {ext: 'heic', mime: 'image/heic-sequence'};
    }
  
    return false;
};

readDirAsync(heicImagesPath).then(async (heicImages) => {
    try {
        console.time('readFileAsync');
        const inputBuffers = await Promise.all(heicImages.map((image) => readFileAsync(`${heicImagesPath}/${image}`)));
        console.timeEnd('readFileAsync');
        
        const heicBuffers = inputBuffers.filter(isHeic);
        console.log(`Filtered ${heicImages.length - heicBuffers.length} HEIC files`);

        console.time('convert');
        const outputBuffers = await Promise.all(heicBuffers.map((buffer, index) => {
            console.log(`Converting image #${index + 1}`);

            try {
                return convert({
                    buffer,
                    format: desiredFormat,
                    quality: 1
                });
            } catch (error) {
                console.error(`An error occured while trying to convert image ${index + 1}`);
            }
        }));
        console.log(`Finished converting ${heicBuffers.length} HEIC buffers to ${desiredFormat} buffers`);
        console.timeEnd('convert');

        console.time('writeFileAsync');
        await Promise.all(outputBuffers.map((buffer, index) => writeFileAsync(`./dist/${index + 1}.${desiredFormat}`, buffer)));
        console.timeEnd('writeFileAsync');
    } catch (error) {
        console.error(error);
    }
});