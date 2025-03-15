let canvas = document.getElementById('noiseCanvas');
let ctx = canvas.getContext('2d');
let generateButton = document.getElementById('generateButton');
let promptInput = document.getElementById('promptInput');
let loadingMessage = document.querySelector('.loading-message');

// Set canvas size
function resizeCanvas() {
  const container = canvas.parentElement;
  canvas.width = container.offsetWidth;
  canvas.height = container.offsetHeight;
}

// Initialize canvas size
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// Generate random noise for a pixel
function getRandomPixel() {
  const value = Math.random() > 0.5 ? 255 : 0;
  return [value, value, value, 255]; // RGBA
}

// Fill canvas with random noise
function generateNoise() {
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  
  for (let i = 0; i < data.length; i += 4) {
    const pixel = getRandomPixel();
    data[i] = pixel[0];     // R
    data[i + 1] = pixel[1]; // G
    data[i + 2] = pixel[2]; // B
    data[i + 3] = pixel[3]; // A
  }
  
  ctx.putImageData(imageData, 0, 0);
}

// Apply noise effect to the generated image
function applyNoiseEffect(image) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      // Calculate aspect ratio preserving dimensions
      const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
      const width = img.width * scale;
      const height = img.height * scale;
      const x = (canvas.width - width) / 2;
      const y = (canvas.height - height) / 2;

      // Draw the image
      ctx.drawImage(img, x, y, width, height);
      
      // Apply noise effect
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      
      for (let i = 0; i < data.length; i += 4) {
        if (Math.random() > 0.85) {
          const noise = getRandomPixel();
          data[i] = noise[0];
          data[i + 1] = noise[1];
          data[i + 2] = noise[2];
        }
      }
      
      ctx.putImageData(imageData, 0, 0);
      resolve();
    };
    img.src = image;
  });
}

// Continuously animate noise
function animateNoise() {
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  
  for (let i = 0; i < data.length; i += 4) {
    if (Math.random() > 0.85) {
      const noise = getRandomPixel();
      data[i] = noise[0];
      data[i + 1] = noise[1];
      data[i + 2] = noise[2];
    }
  }
  
  ctx.putImageData(imageData, 0, 0);
  requestAnimationFrame(animateNoise);
}

// Handle image generation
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

    // Create a local blob URL from the remote image
    const response = await fetch(result.url);
    const blob = await response.blob();
    const localUrl = URL.createObjectURL(blob);

    await applyNoiseEffect(localUrl);
    animateNoise(); // Start continuous noise animation

    // Clean up the object URL after we're done
    URL.revokeObjectURL(localUrl);
  } catch (error) {
    console.error('Error generating image:', error);
  } finally {
    generateButton.disabled = false;
    loadingMessage.style.display = 'none';
  }
}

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