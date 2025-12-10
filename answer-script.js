// Create a BroadcastChannel for communication
const channel = new BroadcastChannel('chat_channel');

// Webcam functionality
const webcam = document.getElementById('webcam');
let stream = null;
let frameInterval = null;

// Function to start webcam
async function startWebcam() {
    try {
        stream = await navigator.mediaDevices. getUserMedia({ 
            video:  { 
                width: { ideal: 1280 },
                height: { ideal: 720 }
            }, 
            audio: false 
        });
        webcam.srcObject = stream;
        webcam.classList.add('active');
        
        // Start sending frames to index.html
        startSendingFrames();
        
        console.log('Webcam started successfully');
    } catch (error) {
        console.error('Error accessing webcam:', error);
        alert('Could not access webcam.  Please check permissions.');
    }
}

// Function to capture and send video frames
function startSendingFrames() {
    const canvas = document. createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    // ADJUST THESE SETTINGS FOR PERFORMANCE: 
    const FPS_INTERVAL = 100;  // Milliseconds between frames (100ms = 10fps)
    const JPEG_QUALITY = 0.7;  // Quality from 0.1 to 1.0 (0.7 = 70%)
    
    // Send frames at the specified interval
    frameInterval = setInterval(() => {
        if (webcam.readyState === webcam.HAVE_ENOUGH_DATA) {
            canvas.width = webcam.videoWidth;
            canvas.height = webcam. videoHeight;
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

// Store current question
let currentQuestion = '';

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
            questionHTML += `<img src="${image.dataUrl}" alt="${image. name}" class="question-image">`;
        });
        questionHTML += '</div>';
    }
    
    questionBox.innerHTML = questionHTML;
    questionBox.classList.add('has-question');
    
    // START WEBCAM WHEN QUESTION IS RECEIVED
    startWebcam();
    
    // Update status
    status.textContent = 'Question received!';
    status.classList.add('active');
    
    // Add to history
    addToHistory('question', question, images);
    
    // Focus on answer input
    answerInput.focus();
    
    // Reset status after 2 seconds
    setTimeout(() => {
        status. textContent = 'Ready to answer';
        status.classList.remove('active');
    }, 2000);
    
    console.log('Question received:', question);
}

// Function to send answer back
function sendAnswer() {
    const answer = answerInput.value.trim();
    
    if (answer === '') {
        alert('Please type an answer first!');
        return;
    }
    
    // Send answer back through the channel
    channel.postMessage({
        type: 'answer',
        answer: answer,
        questionId: Date.now()
    });
    
    // Update status
    status.textContent = 'Answer sent!';
    status.classList.add('active');
    
    // Add to history
    addToHistory('answer', answer);
    
    // Clear the answer input
    answerInput.value = '';
    
    // Reset status after 2 seconds
    setTimeout(() => {
        status.textContent = 'Waiting for questions...';
        status.classList.remove('active');
    }, 2000);
    
    console.log('Answer sent:', answer);
}

// Function to add items to history
function addToHistory(type, text) {
    // Remove empty state if it exists
    const emptyState = historyList.querySelector('.empty-state');
    if (emptyState) {
        emptyState.remove();
    }
    
    // Create history item
    const historyItem = document.createElement('div');
    historyItem.className = `history-item ${type}`;
    
    const now = new Date();
    const timeString = now.toLocaleTimeString();
    
    historyItem.innerHTML = `
        <div class="history-item-label">${type === 'question' ? 'Question' : 'Answer'}</div>
        <div class="history-item-text">${text}</div>
        <div class="history-item-time">${timeString}</div>
    `;
    
    // Add to top of history
    historyList.insertBefore(historyItem, historyList.firstChild);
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

console.log('Answer page initialized and listening for questions...');