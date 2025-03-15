let room = new WebsimSocket();

// Wrap initialization code in DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
  // Get DOM elements
  const elementsToFind = {
    backgroundNoiseCanvas: 'backgroundNoiseCanvas',
    noiseCanvas: 'noiseCanvas',
    generateButton: 'generateButton',
    promptInput: 'promptInput',
    loadingMessage: '.loading-message',
    imageGallery: 'imageGallery',
    noiseSlider: 'noiseSlider'
  };

  const elements = {};
  let initializationError = false;

  // Verify all required elements exist
  for (const [key, id] of Object.entries(elementsToFind)) {
    const element = id.startsWith('.') ? 
      document.querySelector(id) : 
      document.getElementById(id);
    
    if (!element) {
      console.error(`Required element ${id} not found`);
      initializationError = true;
      return;
    }
    elements[key] = element;
  }

  if (initializationError) return;

  // Initialize contexts
  let bgCtx = elements.backgroundNoiseCanvas.getContext('2d');
  let ctx = elements.noiseCanvas.getContext('2d');

  // Set background canvas size
  function resizeBackgroundCanvas() {
    elements.backgroundNoiseCanvas.width = window.innerWidth;
    elements.backgroundNoiseCanvas.height = window.innerHeight;
  }

  resizeBackgroundCanvas();
  window.addEventListener('resize', resizeBackgroundCanvas);

  // Generate static background noise
  function generateBackgroundNoise() {
    const imageData = bgCtx.createImageData(elements.backgroundNoiseCanvas.width, elements.backgroundNoiseCanvas.height);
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

  // Set canvas size
  function resizeCanvas() {
    const container = elements.noiseCanvas.parentElement;
    elements.noiseCanvas.width = container.offsetWidth;
    elements.noiseCanvas.height = container.offsetHeight;
  }

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  function getRandomPixel() {
    return Math.random() > 0.5 ? 255 : 0;
  }

  function generateNoise() {
    const imageData = ctx.getImageData(0, 0, elements.noiseCanvas.width, elements.noiseCanvas.height);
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

  async function applyNoiseEffect(imageUrl, canvas = null) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';  // Enable CORS
      img.onload = () => {
        if (!canvas) {
          canvas = ctx.canvas;
          ctx = canvas.getContext('2d');
        }
        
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
      img.src = imageUrl;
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

    const currentImageData = ctx.createImageData(elements.noiseCanvas.width, elements.noiseCanvas.height);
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

  async function saveGeneratedImage(imageUrl, prompt) {
    try {
      await room.collection('generated_images').create({
        url: imageUrl,
        prompt: prompt
      });
    } catch (error) {
      console.error('Error saving image:', error);
    }
  }

  function createGalleryItem() {
    const item = document.createElement('div');
    item.className = 'gallery-item';
    
    const canvas = document.createElement('canvas');
    canvas.className = 'gallery-canvas';
    item.appendChild(canvas);
    
    return { item, canvas };
  }

  function setupGalleryItem(canvas, imageUrl) {
    const ctx = canvas.getContext('2d');
    
    function resizeGalleryCanvas() {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    }
    
    resizeGalleryCanvas();
    
    // Apply the same noise effect to the gallery item
    applyNoiseEffect(imageUrl, canvas).catch(console.error);
  }

  async function generateImage() {
    const prompt = elements.promptInput.value.trim();
    if (!prompt) return;

    elements.generateButton.disabled = true;
    elements.loadingMessage.style.display = 'block';
    
    try {
      const result = await websim.imageGen({
        prompt: prompt,
        width: 1024,
        height: 1024,
      });

      // Save the generated image to the database
      await saveGeneratedImage(result.url, prompt);

      const response = await fetch(result.url);
      const blob = await response.blob();
      const localUrl = URL.createObjectURL(blob);

      await applyNoiseEffect(localUrl);
      
      URL.revokeObjectURL(localUrl);
    } catch (error) {
      console.error('Error generating image:', error);
    } finally {
      elements.generateButton.disabled = false;
      elements.loadingMessage.style.display = 'none';
    }
  }

  function initGallery() {
    room.collection('generated_images').subscribe((images) => {
      if (!elements.imageGallery) return;
      
      elements.imageGallery.innerHTML = '';
      
      // Sort images by creation date, newest first
      const sortedImages = [...images].sort((a, b) => 
        new Date(b.created_at) - new Date(a.created_at)
      );

      sortedImages.forEach(image => {
        const { item, canvas } = createGalleryItem();
        elements.imageGallery.appendChild(item);
        
        // Add click handler to show in main canvas
        item.addEventListener('click', async () => {
          const response = await fetch(image.url);
          const blob = await response.blob();
          const localUrl = URL.createObjectURL(blob);
          await applyNoiseEffect(localUrl);
          URL.revokeObjectURL(localUrl);
        });
        
        setupGalleryItem(canvas, image.url);
      });
    });
  }

  let noiseThreshold = 0.85;

  // Event listeners
  elements.generateButton.addEventListener('click', generateImage);
  elements.promptInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      generateImage();
    }
  });

  if (elements.noiseSlider) {
    elements.noiseSlider.addEventListener('input', (e) => {
      noiseThreshold = 0.5 + (Number(e.target.value) / 100) * 0.5;
    });
  }

  // Initial setup
  generateNoise();
  animateNoise();
  initGallery();
});