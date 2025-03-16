let bgCanvas = document.getElementById('backgroundNoiseCanvas');
let bgCtx = bgCanvas.getContext('2d');

// Set background canvas size
function resizeBackgroundCanvas() {
  bgCanvas.width = window.innerWidth;
  bgCanvas.height = window.innerHeight;
  // Re-generate background noise when resized
  generateBackgroundNoise();
}

resizeBackgroundCanvas();
window.addEventListener('resize', resizeBackgroundCanvas);

// Generate static background noise
function generateBackgroundNoise() {
  const imageData = bgCtx.createImageData(bgCanvas.width, bgCanvas.height);
  const data = imageData.data;
  
  for (let i = 0; i < data.length; i += 4) {
    const value = getRandomPixel();
    data[i] = value;     // R
    data[i + 1] = value; // G
    data[i + 2] = value; // B
    data[i + 3] = 255;   // A
  }
  
  bgCtx.putImageData(imageData, 0, 0);
}

// Generate background noise only once at start
generateBackgroundNoise();

let canvas = document.getElementById('noiseCanvas');
let ctx = canvas.getContext('2d');
let generateButton = document.getElementById('generateButton');
let promptInput = document.getElementById('promptInput');
let bgToggleButton = document.getElementById('bgToggleButton');
let colorToggleButton = document.getElementById('colorToggleButton');
let loadingMessage = document.querySelector('.loading-message');
let imagesGallery = document.getElementById('imagesGallery');
let noiseThreshold = 0.85;
let isBlackBackground = true; // Default to black background
let isColorEnabled = false; // Default to B&W noise

// Add new variables for color ball effect
let colorBallX = 0;
let colorBallY = 0;
let colorBallVelocityX = 5;
let colorBallVelocityY = 3;
let colorBallRadius = 100; // Radius of color influence
let colorInteractions = []; // Store user color interactions
let recordingColorInteractions = false; // Flag for recording color interactions
let recordingStartTime = null; // Track when recording started
const maxRecordingTime = 3000; // Max recording time in ms (3 seconds)
let gifQuality = 10; // Default GIF quality (10 = high quality, 20 = medium, 30 = low)

// Toggle background color
bgToggleButton.addEventListener('click', () => {
  isBlackBackground = !isBlackBackground;
  bgToggleButton.textContent = isBlackBackground ? 'BLACK Background' : 'WHITE Background';
  bgToggleButton.classList.toggle('white', !isBlackBackground);
});

// Toggle color mode
colorToggleButton.addEventListener('click', () => {
  isColorEnabled = !isColorEnabled;
  
  // Use advanced color mode by default when color mode is enabled
  if (isColorEnabled) {
    // Setup canvas click listener for color mode
    canvas.addEventListener('mousedown', handleCanvasClick);
    canvas.addEventListener('mousemove', handleCanvasMove);
    document.addEventListener('mouseup', handleCanvasRelease);
    // Clear previous color interactions
    colorInteractions = [];
    canvas.classList.add('advanced-color-mode');
  } else {
    // Remove listeners when color mode is disabled
    canvas.removeEventListener('mousedown', handleCanvasClick);
    canvas.removeEventListener('mousemove', handleCanvasMove);
    document.removeEventListener('mouseup', handleCanvasRelease);
    canvas.classList.remove('advanced-color-mode');
  }
  
  colorToggleButton.textContent = isColorEnabled ? 'COLOR Mode ON' : 'COLOR Mode OFF';
  colorToggleButton.classList.toggle('color', isColorEnabled);
});

// Handle canvas click for advanced color mode
function handleCanvasClick(e) {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  
  // Create a new color interaction
  const newInteraction = {
    x: x,
    y: y,
    radius: colorBallRadius,
    createdAt: Date.now(),
    active: true
  };
  
  colorInteractions.push(newInteraction);
}

// Handle canvas move for advanced color mode
function handleCanvasMove(e) {
  if (e.buttons !== 1) return; // Only proceed if mouse button is pressed
  
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  
  // Create a new color interaction at the current mouse position
  const newInteraction = {
    x: x,
    y: y,
    radius: colorBallRadius,
    createdAt: Date.now(),
    active: true
  };
  
  colorInteractions.push(newInteraction);
}

// Handle canvas release
function handleCanvasRelease() {
  // Set all active interactions to inactive
  colorInteractions.forEach(interaction => {
    interaction.active = false;
  });
}

// Set canvas size
function resizeCanvas() {
  const container = canvas.parentElement;
  const containerWidth = container.offsetWidth;
  const containerHeight = container.offsetHeight;
  
  // Make sure we use actual container dimensions
  canvas.width = containerWidth || 300;
  canvas.height = containerHeight || 300;
  
  // Re-apply the current image if one exists
  if (window.originalImageData) {
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = window.originalImageData.width;
    tempCanvas.height = window.originalImageData.height;
    const tempCtx = tempCanvas.getContext('2d');
    tempCtx.putImageData(window.originalImageData, 0, 0);
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw the image at the correct position and scale
    const scale = Math.min(canvas.width / tempCanvas.width, canvas.height / tempCanvas.height);
    const width = tempCanvas.width * scale;
    const height = tempCanvas.height * scale;
    const x = (canvas.width - width) / 2;
    const y = (canvas.height - height) / 2;
    
    ctx.drawImage(tempCanvas, x, y, width, height);
    
    // Update the originalImageData to match the new canvas size
    window.originalImageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    window.backgroundColor = detectBackgroundColor(window.originalImageData);
    
    // Regenerate static noise data for the new canvas size
    window.staticNoiseData = ctx.createImageData(canvas.width, canvas.height);
    const staticData = window.staticNoiseData.data;
    
    // Create a fixed noise pattern for background
    const noisePattern = new Uint8Array(canvas.width * canvas.height);
    for (let i = 0; i < noisePattern.length; i++) {
      noisePattern[i] = getRandomPixel();
    }
    
    // Apply the fixed noise pattern
    for (let i = 0; i < staticData.length; i += 4) {
      const pixelIndex = Math.floor(i / 4);
      const value = noisePattern[pixelIndex];
      staticData[i] = value;
      staticData[i + 1] = value;
      staticData[i + 2] = value;
      staticData[i + 3] = 255;
    }
  }
}

resizeCanvas();

function getRandomPixel() {
  return Math.random() > 0.5 ? 255 : 0;
}

function generateNoise() {
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  
  for (let i = 0; i < data.length; i += 4) {
    const value = getRandomPixel();
    data[i] = value;     // R
    data[i + 1] = value; // G
    data[i + 2] = value; // B
    data[i + 3] = 255;   // A
  }
  
  ctx.putImageData(imageData, 0, 0);
}

// Detect the most common color (likely background)
function detectBackgroundColor(imageData) {
  const colorMap = new Map();
  const data = imageData.data;
  
  for (let i = 0; i < data.length; i += 4) {
    const color = `${data[i]},${data[i + 1]},${data[i + 2]}`;
    colorMap.set(color, (colorMap.get(color) || 0) + 1);
  }
  
  let maxCount = 0;
  let backgroundColor = '0,0,0';
  
  for (const [color, count] of colorMap.entries()) {
    if (count > maxCount) {
      maxCount = count;
      backgroundColor = color;
    }
  }
  
  return backgroundColor.split(',').map(Number);
}

async function applyNoiseEffect(image) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';  // Enable CORS
    img.onload = () => {
      const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
      const width = img.width * scale;
      const height = img.height * scale;
      const x = (canvas.width - width) / 2;
      const y = (canvas.height - height) / 2;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, x, y, width, height);
      
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const bgColor = detectBackgroundColor(imageData);
      
      // Generate static noise ONCE for background areas
      const staticNoiseData = ctx.createImageData(canvas.width, canvas.height);
      const staticData = staticNoiseData.data;
      
      // Create a fixed noise pattern for background
      const noisePattern = new Uint8Array(canvas.width * canvas.height);
      for (let i = 0; i < noisePattern.length; i++) {
        noisePattern[i] = getRandomPixel();
      }
      
      // Apply the fixed noise pattern
      for (let i = 0; i < staticData.length; i += 4) {
        const pixelIndex = Math.floor(i / 4);
        const value = noisePattern[pixelIndex];
        staticData[i] = value;
        staticData[i + 1] = value;
        staticData[i + 2] = value;
        staticData[i + 3] = 255;
      }
      
      window.originalImageData = imageData;
      window.backgroundColor = bgColor;
      window.staticNoiseData = staticNoiseData;
      
      resolve();
    };
    img.src = image;
  });
}

function isBackgroundColor(r, g, b, bgColor, tolerance = 30) {
  return Math.abs(r - bgColor[0]) < tolerance &&
         Math.abs(g - bgColor[1]) < tolerance &&
         Math.abs(b - bgColor[2]) < tolerance;
}

function animateNoise() {
  if (!window.originalImageData || !window.backgroundColor || !window.staticNoiseData) {
    generateNoise();
    requestAnimationFrame(animateNoise);
    return;
  }

  // Update color ball position for automatic mode
  if (isColorEnabled && !colorInteractions.length) {
    colorBallX += colorBallVelocityX;
    colorBallY += colorBallVelocityY;
    
    // Bounce off the edges
    if (colorBallX <= 0 || colorBallX >= canvas.width) {
      colorBallVelocityX *= -1;
    }
    if (colorBallY <= 0 || colorBallY >= canvas.height) {
      colorBallVelocityY *= -1;
    }
  }

  const currentImageData = ctx.createImageData(canvas.width, canvas.height);
  const currentData = currentImageData.data;
  const originalData = window.originalImageData.data;
  const staticData = window.staticNoiseData.data;
  const bgColor = window.backgroundColor;
  
  // Calculate color influence for each pixel based on all active interactions
  const colorInfluenceMap = new Float32Array(canvas.width * canvas.height);
  const fadeTime = 2000; // ms for color to fade out
  const now = Date.now();
  
  if (isColorEnabled) {
    // Update color influence map based on user interactions
    colorInteractions.forEach((interaction, index) => {
      const timeSinceCreation = now - interaction.createdAt;
      
      // Remove old inactive interactions
      if (!interaction.active && timeSinceCreation > fadeTime) {
        return;
      }
      
      // Calculate opacity based on time (fade out effect)
      let opacity = 1;
      if (!interaction.active) {
        opacity = 1 - (timeSinceCreation / fadeTime);
        if (opacity <= 0) return;
      }
      
      // Apply influence to pixels in radius
      for (let y = Math.max(0, Math.floor(interaction.y - interaction.radius)); 
           y < Math.min(canvas.height, Math.ceil(interaction.y + interaction.radius)); y++) {
        for (let x = Math.max(0, Math.floor(interaction.x - interaction.radius)); 
             x < Math.min(canvas.width, Math.ceil(interaction.x + interaction.radius)); x++) {
          const distance = Math.sqrt(
            Math.pow(x - interaction.x, 2) + 
            Math.pow(y - interaction.y, 2)
          );
          
          if (distance < interaction.radius) {
            const pixelIndex = y * canvas.width + x;
            const colorInfluence = Math.max(0, 1 - (distance / interaction.radius)) * opacity;
            
            // Combine influences - take the highest value
            colorInfluenceMap[pixelIndex] = Math.max(colorInfluenceMap[pixelIndex], colorInfluence);
          }
        }
      }
    });
    
    // Clean up old inactive interactions
    colorInteractions = colorInteractions.filter(interaction => {
      const timeSinceCreation = now - interaction.createdAt;
      return interaction.active || timeSinceCreation <= fadeTime;
    });
  }
  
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
        let colorInfluence = 0;
        
        if (colorInteractions.length) {
          // Use the pre-computed influence map for advanced mode
          const pixelIndex = pixelY * canvas.width + pixelX;
          colorInfluence = colorInfluenceMap[pixelIndex];
        } else {
          // Use automatic ball movement for regular color mode
          // Calculate distance from color ball center
          const distance = Math.sqrt(
            Math.pow(pixelX - colorBallX, 2) + 
            Math.pow(pixelY - colorBallY, 2)
          );
          
          // Apply color based on distance from color ball
          if (distance < colorBallRadius) {
            colorInfluence = Math.max(0, 1 - (distance / colorBallRadius));
          }
        }
        
        if (colorInfluence > 0) {
          // Add some randomness to make it more dynamic
          const randomFactor = Math.random() * 0.3;
          const effectiveInfluence = colorInfluence * (0.5 + randomFactor);
          
          // Mix original colors with noise with varying influence
          currentData[i] = Math.floor(r * effectiveInfluence + value * (1 - effectiveInfluence));
          currentData[i + 1] = Math.floor(g * effectiveInfluence + value * (1 - effectiveInfluence));
          currentData[i + 2] = Math.floor(b * effectiveInfluence + value * (1 - effectiveInfluence));
        } else {
          // Outside color influence - just use noise value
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
  
  ctx.putImageData(currentImageData, 0, 0);
  requestAnimationFrame(animateNoise);
}

// Initialize multiplayer connection
const room = new WebsimSocket();

async function generateImage() {
  let prompt = promptInput.value.trim();
  if (!prompt) return;

  // Append background color to the prompt
  const bgText = isBlackBackground ? "black background" : "white background";
  prompt = `${prompt}, ${bgText}`;

  generateButton.disabled = true;
  loadingMessage.style.display = 'block';
  
  try {
    const result = await websim.imageGen({
      prompt: prompt,
      width: 1024,
      height: 1024,
    });

    const response = await fetch(result.url);
    const blob = await response.blob();
    const localUrl = URL.createObjectURL(blob);

    await applyNoiseEffect(localUrl);
    
    // Save image to multiplayer database with the prompt and settings
    await room.collection('screenshots').create({
      prompt: promptInput.value.trim(), // Save original prompt without background text
      imageUrl: result.url,
      backgroundType: isBlackBackground ? 'black' : 'white',
      colorMode: isColorEnabled
    });
    
    // Clean up the object URL after we're done
    URL.revokeObjectURL(localUrl);
  } catch (error) {
    console.error('Error generating image:', error);
  } finally {
    generateButton.disabled = false;
    loadingMessage.style.display = 'none';
  }
}

// Function to display gallery images
function displayGalleryImages(screenshots) {
  imagesGallery.innerHTML = '';
  
  screenshots.forEach(screenshot => {
    const galleryItem = document.createElement('div');
    galleryItem.className = 'gallery-item';
    
    // Create placeholder with prompt text
    galleryItem.innerHTML = `
      <canvas></canvas>
      <div class="image-prompt">${screenshot.prompt}</div>
    `;
    
    const itemCanvas = galleryItem.querySelector('canvas');
    const containerWidth = galleryItem.offsetWidth || 100;
    const containerHeight = galleryItem.offsetHeight || 100;
    itemCanvas.width = containerWidth;
    itemCanvas.height = containerHeight;
    const itemCtx = itemCanvas.getContext('2d');
    
    // Fill with initial static noise to prevent showing the original image
    const initialNoiseData = itemCtx.createImageData(itemCanvas.width, itemCanvas.height);
    const noiseData = initialNoiseData.data;
    for (let i = 0; i < noiseData.length; i += 4) {
      const value = getRandomPixel();
      noiseData[i] = value;     // R
      noiseData[i + 1] = value; // G
      noiseData[i + 2] = value; // B
      noiseData[i + 3] = 255;   // A
    }
    itemCtx.putImageData(initialNoiseData, 0, 0);
    
    let isHovering = false;
    let frameToggle = false;
    let hoverInterval = null;
    let originalImageData = null;
    let backgroundColor = null;
    let staticNoiseData = null;
    
    // Handle hover effect with image processing
    galleryItem.addEventListener('mouseenter', async () => {
      isHovering = true;
      
      try {
        const response = await fetch(screenshot.imageUrl);
        const blob = await response.blob();
        const localUrl = URL.createObjectURL(blob);
        
        const img = new Image();
        img.crossOrigin = 'anonymous';
        
        img.onload = () => {
          // Only process if still hovering
          if (!isHovering) {
            URL.revokeObjectURL(localUrl);
            return;
          }
          
          // Clear any existing animation
          if (hoverInterval) {
            clearInterval(hoverInterval);
          }
          
          // Create a temporary canvas to process the image without displaying it
          const tempCanvas = document.createElement('canvas');
          tempCanvas.width = itemCanvas.width;
          tempCanvas.height = itemCanvas.height;
          const tempCtx = tempCanvas.getContext('2d');
          
          // Draw the image and process it
          const scale = Math.min(itemCanvas.width / img.width, itemCanvas.height / img.height);
          const width = img.width * scale;
          const height = img.height * scale;
          const x = (itemCanvas.width - width) / 2;
          const y = (itemCanvas.height - height) / 2;
          
          tempCtx.clearRect(0, 0, tempCanvas.width, tempCanvas.height);
          tempCtx.drawImage(img, x, y, width, height);
          
          // Get image data and detect background
          originalImageData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
          backgroundColor = detectBackgroundColor(originalImageData);
          
          // Generate static noise pattern for background areas
          staticNoiseData = tempCtx.createImageData(tempCanvas.width, tempCanvas.height);
          const staticData = staticNoiseData.data;
          
          // Create a fixed noise pattern for background
          const noisePattern = new Uint8Array(tempCanvas.width * tempCanvas.height);
          for (let i = 0; i < noisePattern.length; i++) {
            noisePattern[i] = getRandomPixel();
          }
          
          // Apply the fixed noise pattern
          for (let i = 0; i < staticData.length; i += 4) {
            const pixelIndex = Math.floor(i / 4);
            const value = noisePattern[pixelIndex];
            staticData[i] = value;
            staticData[i + 1] = value;
            staticData[i + 2] = value;
            staticData[i + 3] = 255;
          }
          
          // Start animation if still hovering - apply noise filter immediately
          if (isHovering) {
            // Check if screenshot has color mode set, default to false if not specified
            const useColor = !!screenshot.colorMode;
            animateGalleryItemNoise(itemCtx, originalImageData, backgroundColor, staticNoiseData, useColor);
            
            hoverInterval = setInterval(() => {
              if (!isHovering) {
                clearInterval(hoverInterval);
                return;
              }
              
              animateGalleryItemNoise(itemCtx, originalImageData, backgroundColor, staticNoiseData, useColor);
            }, 100);
          }
          
          URL.revokeObjectURL(localUrl);
        };
        
        img.src = localUrl;
      } catch (error) {
        console.error('Error processing gallery image for hover:', error);
      }
    });
    
    galleryItem.addEventListener('mouseleave', () => {
      isHovering = false;
      if (hoverInterval) {
        clearInterval(hoverInterval);
        hoverInterval = null;
      }
      
      // Reset to static noise when not hovering
      const resetNoiseData = itemCtx.createImageData(itemCanvas.width, itemCanvas.height);
      const resetData = resetNoiseData.data;
      for (let i = 0; i < resetData.length; i += 4) {
        const value = getRandomPixel();
        resetData[i] = value;
        resetData[i + 1] = value;
        resetData[i + 2] = value;
        resetData[i + 3] = 255;
      }
      itemCtx.putImageData(resetNoiseData, 0, 0);
    });
    
    galleryItem.addEventListener('click', async () => {
      promptInput.value = screenshot.prompt;
      // Set the background toggle to match the screenshot's background
      if (screenshot.backgroundType) {
        isBlackBackground = screenshot.backgroundType === 'black';
        bgToggleButton.textContent = isBlackBackground ? 'BLACK Background' : 'WHITE Background';
        bgToggleButton.classList.toggle('white', !isBlackBackground);
      }
      
      // Set the color mode to match the screenshot's color mode
      if (screenshot.hasOwnProperty('colorMode')) {
        isColorEnabled = !!screenshot.colorMode;
        colorToggleButton.textContent = isColorEnabled ? 'COLOR Mode ON' : 'COLOR Mode OFF';
        colorToggleButton.classList.toggle('color', isColorEnabled);
      }
      
      try {
        const response = await fetch(screenshot.imageUrl);
        const blob = await response.blob();
        const localUrl = URL.createObjectURL(blob);
        await applyNoiseEffect(localUrl);
        URL.revokeObjectURL(localUrl);
      } catch (error) {
        console.error('Error loading gallery image:', error);
      }
    });
    
    imagesGallery.appendChild(galleryItem);
  });
}

// Function to animate noise in gallery items - matches the main scene animation
function animateGalleryItemNoise(ctx, originalImageData, bgColor, staticNoiseData, useColor = false) {
  if (!originalImageData || !bgColor || !staticNoiseData) return;

  const currentImageData = ctx.createImageData(originalImageData.width, originalImageData.height);
  const currentData = currentImageData.data;
  const originalData = originalImageData.data;
  const staticData = staticNoiseData.data;
  
  // Use a local ball position for gallery items
  let localBallX, localBallY;
  if (useColor) {
    // Scale the ball position relative to this canvas size
    localBallX = (colorBallX / canvas.width) * originalImageData.width;
    localBallY = (colorBallY / canvas.height) * originalImageData.height;
  }
  
  for (let i = 0; i < currentData.length; i += 4) {
    const r = originalData[i];
    const g = originalData[i + 1];
    const b = originalData[i + 2];
    
    if (!isBackgroundColor(r, g, b, bgColor)) {
      // Animate foreground pixels with dynamic noise
      const value = getRandomPixel();
      
      if (useColor) {
        // Calculate pixel position
        const pixelX = (i / 4) % originalImageData.width;
        const pixelY = Math.floor((i / 4) / originalImageData.width);
        
        // Calculate distance from color ball center
        const distance = Math.sqrt(
          Math.pow(pixelX - localBallX, 2) + 
          Math.pow(pixelY - localBallY, 2)
        );
        
        // Scale the radius relative to this canvas size
        const scaledRadius = (colorBallRadius / canvas.width) * originalImageData.width;
        
        // Apply color based on distance from color ball
        if (distance < scaledRadius) {
          // Distance based color influence (stronger at center, fades at edges)
          const colorInfluence = Math.max(0, 1 - (distance / scaledRadius));
          
          // Add some randomness to make it more dynamic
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
  
  ctx.putImageData(currentImageData, 0, 0);
}

// Subscribe to database changes
room.collection('screenshots').subscribe(screenshots => {
  displayGalleryImages(screenshots);
});

// Event listeners
generateButton.addEventListener('click', generateImage);
promptInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    generateImage();
  }
});

// Initial noise generation
generateNoise();
animateNoise();

// Update gallery item canvas sizes when window resizes
window.addEventListener('resize', () => {
  resizeCanvas();
  resizeBackgroundCanvas();
  
  // Update gallery item canvases with proper sizing
  const galleryItems = document.querySelectorAll('.gallery-item');
  galleryItems.forEach(galleryItem => {
    const itemCanvas = galleryItem.querySelector('canvas');
    if (itemCanvas) {
      // Use actual measured dimensions or fallback to minimum sizes
      itemCanvas.width = galleryItem.offsetWidth || 100;
      itemCanvas.height = galleryItem.offsetHeight || 100;
    }
  });
});

// Add GIF.js worker setup
let gifWorkerBlob = null;

// Fetch GIF Worker
fetch('https://unpkg.com/gif.js@0.2.0/dist/gif.worker.js')
    .then(response => response.blob())
    .then(blob => {
        gifWorkerBlob = blob;
    });

// Add GIF Download functionality
let downloadGifButton = document.getElementById('downloadGifButton');
let gifProgress = document.getElementById('gifProgress');
let gifProgressText = document.getElementById('gifProgressText');

downloadGifButton.addEventListener('click', generateAndDownloadGif);

function setupGifQualityControl() {
  const container = document.querySelector('.input-container');
  
  // Create quality selector
  const qualitySelector = document.createElement('select');
  qualitySelector.id = 'gifQualitySelector';
  qualitySelector.innerHTML = `
    <option value="5">Highest Quality (Large Size)</option>
    <option value="10" selected>High Quality</option>
    <option value="20">Medium Quality</option>
    <option value="30">Low Quality (Small Size)</option>
  `;
  
  qualitySelector.addEventListener('change', (e) => {
    gifQuality = parseInt(e.target.value);
  });
  
  container.appendChild(qualitySelector);
}

// Call the function to add quality control
setupGifQualityControl();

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
        quality: gifQuality, // Use the quality setting selected by user
        width: canvas.width,
        height: canvas.height,
        workerScript: URL.createObjectURL(gifWorkerBlob),
        transparent: isBlackBackground ? null : 0x00000000
    });
    
    // Set up progress tracking
    gif.on('progress', p => {
        gifProgressText.textContent = `${Math.round(p * 100)}%`;
    });

    // Generate frames for the GIF
    const framesCount = 180; // Increased frame count for smoother animation
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const tempCtx = tempCanvas.getContext('2d');
    
    // If color mode is on, prompt user to record color interactions
    let gifColorInteractions = [];
    let recordingMessage = null;
    
    if (isColorEnabled) {
        // Create a temporary recording dialog
        recordingMessage = document.createElement('div');
        recordingMessage.style.position = 'absolute';
        recordingMessage.style.top = '10px';
        recordingMessage.style.left = '50%';
        recordingMessage.style.transform = 'translateX(-50%)';
        recordingMessage.style.backgroundColor = 'rgba(0,0,0,0.8)';
        recordingMessage.style.color = 'white';
        recordingMessage.style.padding = '10px 20px';
        recordingMessage.style.borderRadius = '5px';
        recordingMessage.style.zIndex = '1000';
        recordingMessage.innerHTML = 'Click and move on the image to add color effects.<br>Recording color interactions for GIF export... <span id="recordingTime">3</span>s';
        document.body.appendChild(recordingMessage);
        
        // Start recording color interactions
        recordingColorInteractions = true;
        recordingStartTime = Date.now();
        colorInteractions = []; // Clear previous interactions
        
        // Update countdown timer
        const countdownInterval = setInterval(() => {
            const elapsed = Date.now() - recordingStartTime;
            const remaining = Math.max(0, Math.ceil((maxRecordingTime - elapsed) / 1000));
            const timeElement = document.getElementById('recordingTime');
            if (timeElement) timeElement.textContent = remaining;
            
            if (elapsed >= maxRecordingTime) {
                clearInterval(countdownInterval);
                recordingColorInteractions = false;
                
                // Capture final interactions
                gifColorInteractions = [...colorInteractions];
                
                // Update message
                recordingMessage.textContent = 'Processing your GIF...';
                continueGifGeneration();
            }
        }, 100);
        
        // Allow the user to skip the remaining recording time
        const skipButton = document.createElement('button');
        skipButton.textContent = 'Continue to GIF Export';
        skipButton.style.marginTop = '10px';
        skipButton.style.padding = '5px 10px';
        skipButton.style.borderRadius = '5px';
        skipButton.style.backgroundColor = '#4CAF50';
        skipButton.style.color = 'white';
        skipButton.style.border = 'none';
        skipButton.style.cursor = 'pointer';
        skipButton.style.display = 'block';
        skipButton.style.margin = '10px auto 0';
        recordingMessage.appendChild(skipButton);
        
        skipButton.addEventListener('click', () => {
            clearInterval(countdownInterval);
            recordingColorInteractions = false;
            
            // Capture final interactions
            gifColorInteractions = [...colorInteractions];
            
            // Update message
            recordingMessage.textContent = 'Processing your GIF...';
            continueGifGeneration();
        });
    } else {
        // If color mode is off, continue directly to GIF generation
        continueGifGeneration();
    }
    
    function continueGifGeneration() {
        // Save current color ball position/velocity to restore later
        const savedColorBallX = colorBallX;
        const savedColorBallY = colorBallY;
        const savedVelocityX = colorBallVelocityX;
        const savedVelocityY = colorBallVelocityY;
        
        // Use a faster velocity for the color ball in the GIF to match visual speed
        let gifColorBallVelocityX = colorBallVelocityX * 3; 
        let gifColorBallVelocityY = colorBallVelocityY * 3;
        let gifColorBallX = colorBallX;
        let gifColorBallY = colorBallY;
        
        // Prepare color influence map for each frame
        const frameTimeMs = maxRecordingTime / framesCount;
        
        for (let frameNum = 0; frameNum < framesCount; frameNum++) {
            // Update color ball position for automatic mode
            if (isColorEnabled && gifColorInteractions.length === 0) {
                gifColorBallX += gifColorBallVelocityX;
                gifColorBallY += gifColorBallVelocityY;
                
                // Bounce off the edges
                if (gifColorBallX <= 0 || gifColorBallX >= canvas.width) {
                    gifColorBallVelocityX *= -1;
                    gifColorBallX += gifColorBallVelocityX;
                }
                if (gifColorBallY <= 0 || gifColorBallY >= canvas.height) {
                    gifColorBallVelocityY *= -1;
                    gifColorBallY += gifColorBallVelocityY;
                }
            }

            // Create a frame with current noise pattern and color
            const currentImageData = ctx.createImageData(canvas.width, canvas.height);
            const currentData = currentImageData.data;
            const originalData = window.originalImageData.data;
            const staticData = window.staticNoiseData.data;
            const bgColor = window.backgroundColor;
            
            // For color mode, calculate the color influence map for this frame
            const colorInfluenceMap = new Float32Array(canvas.width * canvas.height);
            const frameTime = frameNum * frameTimeMs;
            const fadeTime = 2000; // ms for color to fade out
            
            if (isColorEnabled && gifColorInteractions.length > 0) {
                // Calculate which interactions are active at this frame time
                gifColorInteractions.forEach(interaction => {
                    const timeDiff = frameTime - (interaction.createdAt - gifColorInteractions[0].createdAt);
                    
                    // Skip if this interaction hasn't happened yet or has faded out
                    if (timeDiff < 0 || (!interaction.active && timeDiff > fadeTime)) {
                        return;
                    }
                    
                    // Calculate opacity based on time (fade out effect)
                    let opacity = 1;
                    if (!interaction.active && timeDiff > 0) {
                        opacity = 1 - (timeDiff / fadeTime);
                        if (opacity <= 0) return;
                    }
                    
                    // Apply influence to pixels in radius
                    for (let y = Math.max(0, Math.floor(interaction.y - interaction.radius)); 
                         y < Math.min(canvas.height, Math.ceil(interaction.y + interaction.radius)); y++) {
                        for (let x = Math.max(0, Math.floor(interaction.x - interaction.radius)); 
                             x < Math.min(canvas.width, Math.ceil(interaction.x + interaction.radius)); x++) {
                            const distance = Math.sqrt(
                                Math.pow(x - interaction.x, 2) + 
                                Math.pow(y - interaction.y, 2)
                            );
                            
                            if (distance < interaction.radius) {
                                const pixelIndex = y * canvas.width + x;
                                const influence = Math.max(0, 1 - (distance / interaction.radius)) * opacity;
                                
                                // Combine influences - take the highest value
                                colorInfluenceMap[pixelIndex] = Math.max(colorInfluenceMap[pixelIndex], influence);
                            }
                        }
                    }
                });
            }
            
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
                        let colorInfluence = 0;
                        
                        if (gifColorInteractions.length > 0) {
                            // Use the pre-computed influence map for recorded interactions
                            const pixelIndex = pixelY * canvas.width + pixelX;
                            colorInfluence = colorInfluenceMap[pixelIndex];
                        } else {
                            // Calculate distance from color ball center for automatic mode
                            const distance = Math.sqrt(
                              Math.pow(pixelX - gifColorBallX, 2) + 
                              Math.pow(pixelY - gifColorBallY, 2)
                            );
                            
                            // Apply color based on distance from color ball
                            if (distance < colorBallRadius) {
                                colorInfluence = Math.max(0, 1 - (distance / colorBallRadius));
                            }
                        }
                        
                        if (colorInfluence > 0) {
                            // Add some randomness to make it more dynamic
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
                delay: 50, 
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
            
            // Hide progress and recording message
            gifProgress.style.display = 'none';
            downloadGifButton.disabled = false;
            
            if (recordingMessage) {
                document.body.removeChild(recordingMessage);
            }
        });
        
        // Start rendering
        gif.render();
    }
}