// ... existing code ...

async function generateAndDownloadGif() {
    if (!window.originalImageData) {
        alert('Please generate an image first!');
        return;
    }

    // Wait for GIF worker to be ready
    if (!gifWorkerBlob) {
        await new Promise(resolve => {
            const checkWorker = () => {
                if (gifWorkerBlob) {
                    resolve();
                } else {
                    setTimeout(checkWorker, 100);
                }
            };
            checkWorker();
        });
    }
    
    // Show progress indicator
    gifProgress.style.display = 'block';
    gifProgressText.textContent = '0%';
    downloadGifButton.disabled = true;
    
    // Create a GIF instance
    const gif = new GIF({
        workers: 2,
        quality: 10,
        width: canvas.width,
        height: canvas.height,
        workerScript: URL.createObjectURL(gifWorkerBlob),
        transparent: isBlackBackground ? null : 0x00000000
    });
    
    // Set up progress tracking
    gif.on('progress', p => {
        gifProgressText.textContent = `${Math.round(p * 100)}%`;
    });

    // Generate frames for the GIF - increase frame count for smoother animation
    const framesCount = 60; // Increased from 30 to 60 frames for smoother animation
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const tempCtx = tempCanvas.getContext('2d');
    
    // Save current color ball position/velocity to restore later
    const savedColorBallX = colorBallX;
    const savedColorBallY = colorBallY;
    const savedVelocityX = colorBallVelocityX;
    const savedVelocityY = colorBallVelocityY;
    
    // Increase color ball velocity for animation to match screen speed
    const exportVelocityX = colorBallVelocityX * 2; // Double the velocity for faster movement
    const exportVelocityY = colorBallVelocityY * 2; // Double the velocity for faster movement
    let exportColorBallX = colorBallX;
    let exportColorBallY = colorBallY;
    
    for (let frameNum = 0; frameNum < framesCount; frameNum++) {
        // Update color ball position for smooth animation with increased velocity
        if (isColorEnabled) {
            exportColorBallX += exportVelocityX;
            exportColorBallY += exportVelocityY;
            
            // Bounce off the edges
            if (exportColorBallX <= 0 || exportColorBallX >= canvas.width) {
                exportVelocityX *= -1;
            }
            if (exportColorBallY <= 0 || exportColorBallY >= canvas.height) {
                exportVelocityY *= -1;
            }
        }

        // Create a frame with current noise pattern and color ball position
        const currentImageData = ctx.createImageData(canvas.width, canvas.height);
        const currentData = currentImageData.data;
        const originalData = window.originalImageData.data;
        const staticData = window.staticNoiseData.data;
        const bgColor = window.backgroundColor;
        
        for (let i = 0; i < currentData.length; i += 4) {
            const r = originalData[i];
            const g = originalData[i + 1];
            const b = originalData[i + 2];
            
            if (!isBackgroundColor(r, g, b, bgColor)) {
                // Animate foreground pixels with dynamic noise
                const value = getRandomPixel();
                
                if (isColorEnabled) {
                    // Calculate pixel position
                    const pixelX = (i / 4) % canvas.width;
                    const pixelY = Math.floor((i / 4) / canvas.width);
                    
                    // Calculate distance from color ball center using the export ball position
                    const distance = Math.sqrt(
                      Math.pow(pixelX - exportColorBallX, 2) + 
                      Math.pow(pixelY - exportColorBallY, 2)
                    );
                    
                    // Apply color based on distance from color ball
                    if (distance < colorBallRadius) {
                        // Distance based color influence
                        const colorInfluence = Math.max(0, 1 - (distance / colorBallRadius));
                        const randomFactor = Math.random() * 0.3;
                        const effectiveInfluence = colorInfluence * (0.5 + randomFactor);
                        
                        // Mix original colors with noise with varying influence
                        currentData[i] = Math.floor(r * effectiveInfluence + value * (1 - effectiveInfluence));
                        currentData[i + 1] = Math.floor(g * effectiveInfluence + value * (1 - effectiveInfluence));
                        currentData[i + 2] = Math.floor(b * effectiveInfluence + value * (1 - effectiveInfluence));
                    } else {
                        // Outside color ball radius - just use noise value
                        currentData[i] = value;
                        currentData[i + 1] = value;
                        currentData[i + 2] = value;
                    }
                } else {
                    // B&W mode: Just use noise value for all channels
                    currentData[i] = value;
                    currentData[i + 1] = value;
                    currentData[i + 2] = value;
                }
                
                currentData[i + 3] = 255;
            } else {
                // Use the pre-generated static noise for background
                currentData[i] = staticData[i];
                currentData[i + 1] = staticData[i + 1];
                currentData[i + 2] = staticData[i + 2];
                currentData[i + 3] = 255;
            }
        }
        
        // Draw frame to temp canvas
        tempCtx.putImageData(currentImageData, 0, 0);
        
        // Add frame to GIF
        gif.addFrame(tempCanvas, {
            delay: 50, // 50ms delay between frames (20 fps) - faster than original 100ms
            copy: true
        });
    }
    
    // Restore original color ball position and velocity
    colorBallX = savedColorBallX;
    colorBallY = savedColorBallY;
    colorBallVelocityX = savedVelocityX;
    colorBallVelocityY = savedVelocityY;
    
    // Complete GIF generation and download
    gif.on('finished', function(blob) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'noisy-screenshot.gif';
        link.click();
        
        // Cleanup
        setTimeout(() => {
            URL.revokeObjectURL(url);
        }, 1000);
        
        // Hide progress and enable download button
        gifProgress.style.display = 'none';
        downloadGifButton.disabled = false;
    });
    
    // Start rendering
    gif.render();
}

// ... existing code ...