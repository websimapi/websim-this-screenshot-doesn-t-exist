let bgCanvas = document.getElementById('backgroundNoiseCanvas');
let bgCtx = bgCanvas.getContext('2d');

// Set background canvas size
function resizeBackgroundCanvas() {
  bgCanvas.width = window.innerWidth;
  bgCanvas.height = window.innerHeight;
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
let loadingMessage = document.querySelector('.loading-message');
let imagesGallery = document.getElementById('imagesGallery');
let noiseThreshold = 0.85;

// Set canvas size
function resizeCanvas() {
  const container = canvas.parentElement;
  canvas.width = container.offsetWidth;
  canvas.height = container.offsetHeight;
}

resizeCanvas();
window.addEventListener('resize', resizeCanvas);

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
      
      // Apply the fixed noise pattern to background areas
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
      currentData[i] = value;
      currentData[i + 1] = value;
      currentData[i + 2] = value;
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
  const prompt = promptInput.value.trim();
  if (!prompt) return;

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
    
    // Save image to multiplayer database
    await room.collection('screenshots').create({
      prompt: prompt,
      imageUrl: result.url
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
      <div class="placeholder"></div>
      <div class="image-prompt">${screenshot.prompt}</div>
    `;
    
    const placeholder = galleryItem.querySelector('.placeholder');
    let isHovering = false;
    let frameToggle = false;
    let hoverInterval = null;
    
    // Create separate canvas for this gallery item
    const itemCanvas = document.createElement('canvas');
    itemCanvas.width = 150;
    itemCanvas.height = 150;
    const itemCtx = itemCanvas.getContext('2d');
    placeholder.appendChild(itemCanvas);
    
    // Handle hover effect with two alternating frames
    galleryItem.addEventListener('mouseenter', async () => {
      isHovering = true;
      
      try {
        const response = await fetch(screenshot.imageUrl);
        const blob = await response.blob();
        const localUrl = URL.createObjectURL(blob);
        
        const img = new Image();
        img.crossOrigin = 'anonymous';
        
        img.onload = () => {
          // Draw image on canvas but don't display it
          const tempCanvas = document.createElement('canvas');
          tempCanvas.width = itemCanvas.width;
          tempCanvas.height = itemCanvas.height;
          const tempCtx = tempCanvas.getContext('2d');
          
          const scale = Math.min(tempCanvas.width / img.width, tempCanvas.height / img.height);
          const width = img.width * scale;
          const height = img.height * scale;
          const x = (tempCanvas.width - width) / 2;
          const y = (tempCanvas.height - height) / 2;
          
          tempCtx.drawImage(img, x, y, width, height);
          
          // Get image data to detect background
          const imageData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
          const bgColor = detectBackgroundColor(imageData);
          
          // Generate two frames of noise patterns based on the image data
          const frame1 = generateNoiseFrameFromImage(imageData, bgColor);
          const frame2 = generateNoiseFrameFromImage(imageData, bgColor);
          
          // Start alternating between the two frames
          if (isHovering) {
            // Apply first frame immediately
            itemCtx.putImageData(frame1, 0, 0);
            
            hoverInterval = setInterval(() => {
              if (!isHovering) {
                clearInterval(hoverInterval);
                return;
              }
              
              frameToggle = !frameToggle;
              itemCtx.putImageData(frameToggle ? frame1 : frame2, 0, 0);
            }, 300);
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
      // Clear canvas when not hovering
      itemCtx.clearRect(0, 0, itemCanvas.width, itemCanvas.height);
    });
    
    galleryItem.addEventListener('click', async () => {
      promptInput.value = screenshot.prompt;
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

// Generate a noise frame based on image data
function generateNoiseFrameFromImage(imageData, bgColor) {
  const data = imageData.data;
  const newImageData = new ImageData(
    new Uint8ClampedArray(data.length), 
    imageData.width, 
    imageData.height
  );
  const newData = newImageData.data;
  
  // Cache for static background noise
  const staticNoise = new Map();
  
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    
    if (!isBackgroundColor(r, g, b, bgColor)) {
      // Dynamic noise for foreground
      const value = getRandomPixel();
      newData[i] = value;
      newData[i + 1] = value;
      newData[i + 2] = value;
      newData[i + 3] = 255;
    } else {
      // Static noise for background
      const pixelIndex = Math.floor(i / 4);
      if (!staticNoise.has(pixelIndex)) {
        staticNoise.set(pixelIndex, getRandomPixel());
      }
      const value = staticNoise.get(pixelIndex);
      newData[i] = value;
      newData[i + 1] = value;
      newData[i + 2] = value;
      newData[i + 3] = 255;
    }
  }
  
  return newImageData;
}

// Replace previous generateNoiseFrame function
function generateNoiseFrame(itemCtx, width, height) {
  // This function is now replaced by generateNoiseFrameFromImage
  const imageData = itemCtx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const bgColor = detectBackgroundColor(imageData);
  
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    
    if (!isBackgroundColor(r, g, b, bgColor)) {
      // Apply noise to foreground pixels
      const value = getRandomPixel();
      data[i] = value;
      data[i + 1] = value;
      data[i + 2] = value;
      data[i + 3] = 255;
    } else {
      // Apply static noise to background pixels
      const value = getRandomPixel();
      data[i] = value;
      data[i + 1] = value;
      data[i + 2] = value;
      data[i + 3] = 255;
    }
  }
  
  return imageData;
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