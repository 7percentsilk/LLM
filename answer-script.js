// Create a BroadcastChannel for communication
const channel = new BroadcastChannel('chat_channel');

// Webcam functionality
const webcam = document.getElementById('webcam');
let stream = null;
let frameInterval = null;

// Function to start webcam
async function startWebcam() {
    try {
        stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
                width: { ideal: 1280 },
                height: { ideal: 720 }
            }, 
            audio: false 
        });
        webcam.srcObject = stream;
        webcam.classList.add('active');
        
        // Start sending frames to index.html
        startSendingFrames();
        
        // Show stop webcam button
        if (stopWebcamBtn) {
            stopWebcamBtn.style. display = 'flex';
        }
        
        console.log('Webcam started successfully');
    } catch (error) {
        console.error('Error accessing webcam:', error);
        alert('Could not access webcam. Please check permissions.');
    }
}

// Function to capture and send video frames
function startSendingFrames() {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    // ADJUST THESE SETTINGS FOR PERFORMANCE:  
    const FPS_INTERVAL = 100;  // Milliseconds between frames (100ms = 10fps)
    const JPEG_QUALITY = 0.7;  // Quality from 0.1 to 1.0 (0.7 = 70%)
    
    // Send frames at the specified interval
    frameInterval = setInterval(() => {
        if (webcam.readyState === webcam.HAVE_ENOUGH_DATA) {
            canvas.width = webcam.videoWidth;
            canvas.height = webcam.videoHeight;
            ctx.drawImage(webcam, 0, 0, canvas.width, canvas.height);
            
            // Convert canvas to data URL and send via BroadcastChannel
            const frameData = canvas.toDataURL('image/jpeg', JPEG_QUALITY);

            channel.postMessage({
                type: 'webcam_frame',
                frame: frameData
            });
        }
    }, FPS_INTERVAL);
}

// Function to stop webcam
function stopWebcam() {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        webcam.srcObject = null;
        webcam.classList.remove('active');
        stream = null;
        
        // Stop sending frames
        if (frameInterval) {
            clearInterval(frameInterval);
            frameInterval = null;
        }
        
        // Hide stop webcam button
        if (stopWebcamBtn) {
            stopWebcamBtn.style.display = 'none';
        }
        
        // Notify index.html that webcam stopped
        channel.postMessage({
            type: 'webcam_stopped'
        });
        
        console.log('Webcam stopped');
    }
}

// Get DOM elements
const questionBox = document.getElementById('questionBox');
const answerInput = document.getElementById('answerInput');
const sendBtn = document.getElementById('sendBtn');
const historyList = document.getElementById('historyList');
const status = document.getElementById('status');
const stopWebcamBtn = document.getElementById('stopWebcamBtn');
const answerFileInput = document.getElementById('answerFileInput');
const answerAttachBtn = document.getElementById('answerAttachBtn');

// Store current question
let currentQuestion = '';

// Store selected images for answer
let selectedAnswerImages = [];

// Image preview container for answers
let answerImagePreviewContainer = null;

// Handle stop webcam button click
if (stopWebcamBtn) {
    stopWebcamBtn. addEventListener('click', () => {
        stopWebcam();
        console.log('Webcam manually stopped by user');
    });
}

// Initialize answer image preview container
function initAnswerImagePreviewContainer() {
    if (!answerImagePreviewContainer) {
        answerImagePreviewContainer = document.createElement('div');
        answerImagePreviewContainer.className = 'answer-image-preview-container';
        answerImagePreviewContainer. style.display = 'none';
        
        // Insert before the answer controls
        const answerSection = document.querySelector('.answer-section');
        const controls = answerSection.querySelector('.answer-controls');
        answerSection.insertBefore(answerImagePreviewContainer, controls);
    }
}

// Handle attachment button click
if (answerAttachBtn) {
    answerAttachBtn.addEventListener('click', () => {
        answerFileInput.click();
    });
}

// Handle file selection
if (answerFileInput) {
    answerFileInput.addEventListener('change', (e) => {
        const files = Array.from(e.target.files);
        
        files.forEach(file => {
            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                
                reader.onload = (event) => {
                    selectedAnswerImages.push({
                        file: file,
                        dataUrl: event.target.result,
                        name: file.name
                    });
                    updateAnswerImagePreviews();
                };
                
                reader.readAsDataURL(file);
            }
        });
        
        // Reset file input
        answerFileInput. value = '';
    });
}

// Update answer image previews
function updateAnswerImagePreviews() {
    initAnswerImagePreviewContainer();
    
    if (selectedAnswerImages.length === 0) {
        answerImagePreviewContainer.style. display = 'none';
        return;
    }
    
    answerImagePreviewContainer.style. display = 'flex';
    answerImagePreviewContainer.innerHTML = '';
    
    selectedAnswerImages.forEach((image, index) => {
        const previewDiv = document.createElement('div');
        previewDiv.className = 'answer-image-preview';
        
        const img = document.createElement('img');
        img.src = image.dataUrl;
        img.alt = image.name;
        
        const removeBtn = document.createElement('button');
        removeBtn.className = 'answer-image-preview-remove';
        removeBtn. innerHTML = '×';
        removeBtn.onclick = () => removeAnswerImage(index);
        
        previewDiv.appendChild(img);
        previewDiv. appendChild(removeBtn);
        answerImagePreviewContainer.appendChild(previewDiv);
    });
}

// Remove image from answer selection
function removeAnswerImage(index) {
    selectedAnswerImages.splice(index, 1);
    updateAnswerImagePreviews();
}

// Listen for messages from the main page
channel.onmessage = (event) => {
    const data = event.data;
    
    if (data.type === 'question') {
        receiveQuestion(data.question, data.images || []);
    }
};

// Function to receive and display question
function receiveQuestion(question, images = []) {
    currentQuestion = question;
    
    // Update question box
    let questionHTML = `<p>${question}</p>`;
    
    // Add images if present
    if (images && images.length > 0) {
        questionHTML += '<div class="question-images">';
        images. forEach(image => {
            questionHTML += `<img src="${image.dataUrl}" alt="${image.name}" class="question-image">`;
        });
        questionHTML += '</div>';
    }
    
    questionBox.innerHTML = questionHTML;
    questionBox.classList.add('has-question');
    
    // START WEBCAM WHEN QUESTION IS RECEIVED
    startWebcam();
    
    // Update status - NO ANIMATION
    status.textContent = 'Question received! ';
    status.classList.add('active');
    
    // Add to history
    addToHistory('question', question, images);
    
    // Focus on answer input
    answerInput.focus();
    
    // Reset status after 2 seconds
    setTimeout(() => {
        status.textContent = 'Ready to answer';
        status.classList.remove('active');
    }, 2000);
    
    console.log('Question received:', question);
}

// Function to send answer back
function sendAnswer() {
    const answer = answerInput.value. trim();
    
    // Allow sending if there's text OR images
    if (answer === '' && selectedAnswerImages.length === 0) {
        alert('Please type an answer or attach files first!');
        return;
    }
    
    // Use default text if no answer but has images
    const answerText = answer !== '' ? answer : '📎 File(s) attached';
    
    // Create answer data with images
    const answerData = {
        text: answerText,
        images: selectedAnswerImages. map(img => ({
            dataUrl: img.dataUrl,
            name: img. name
        })),
        timestamp: Date.now()
    };
    
    // Send answer back through the channel
    channel.postMessage({
        type: 'answer',
        answer: answerText,
        images: answerData.images,
        questionId: Date.now()
    });
    
    // STOP WEBCAM after sending answer
    stopWebcam();
    
    // Update status
    status.textContent = 'Answer sent!';
    status.classList.add('active');
    
    // Add to history with images
    addToHistory('answer', answerText, answerData.images);
    
    // Clear the answer input and selected images
    answerInput.value = '';
    selectedAnswerImages = [];
    updateAnswerImagePreviews();
    
    // Reset status after 2 seconds
    setTimeout(() => {
        status.textContent = 'Waiting for questions...';
        status.classList. remove('active');
    }, 2000);
    
    console.log('Answer sent:', answerText, 'with', answerData.images.length, 'images');
}

// Function to add items to history
function addToHistory(type, text, images = []) {
    // Remove empty state if it exists
    const emptyState = historyList.querySelector('.empty-state');
    if (emptyState) {
        emptyState. remove();
    }
    
    // Create history item
    const historyItem = document.createElement('div');
    historyItem.className = `history-item ${type}`;
    
    const now = new Date();
    const timeString = now.toLocaleTimeString();
    
    let historyHTML = `
        <div class="history-item-label">${type === 'question' ? 'Question' : 'Answer'}</div>
        <div class="history-item-text">${text}</div>
    `;
    
    // Add images if present
    if (images && images.length > 0) {
        historyHTML += '<div class="history-item-images">';
        images.forEach(image => {
            historyHTML += `<img src="${image.dataUrl}" alt="${image. name}" class="history-item-image" onclick="window.open('${image.dataUrl}', '_blank')">`;
        });
        historyHTML += '</div>';
    }
    
    historyHTML += `<div class="history-item-time">${timeString}</div>`;
    
    historyItem. innerHTML = historyHTML;
    
    // Add to top of history
    historyList. insertBefore(historyItem, historyList.firstChild);
}

// Event listener for send button
sendBtn.addEventListener('click', sendAnswer);

// Event listener for Enter key (Ctrl+Enter to send)
answerInput.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === 'Enter') {
        sendAnswer();
    }
});

// Send a test message to check if main page is open
channel.postMessage({
    type: 'answer_page_ready'
});

console.log('Answer page initialized and listening for questions.. .');