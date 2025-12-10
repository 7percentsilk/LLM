// Create a BroadcastChannel for communication
const channel = new BroadcastChannel('chat_channel');

// Get DOM elements
const chatInput = document. getElementById('chatInput');
const modelSelector = document.querySelector('.model-selector');
const navBtns = document.querySelectorAll('.nav-btn');
const chatContainer = document.querySelector('.chat-container');
const welcomeTitle = document.querySelector('.welcome-title');

// Webcam functionality - Get the img element
const webcamDisplay = document.getElementById('webcam');
// Get additional DOM elements
const fileInput = document.getElementById('fileInput');
const attachmentBtn = document.getElementById('attachmentBtn');
const newChatBtn = document. getElementById('newChatBtn');

// Store selected images
let selectedImages = [];

// Image preview container
let imagePreviewContainer = null;

// Initialize image preview container
function initImagePreviewContainer() {
    if (! imagePreviewContainer) {
        imagePreviewContainer = document.createElement('div');
        imagePreviewContainer.className = 'image-preview-container';
        imagePreviewContainer.style.display = 'none';
        chatContainer.insertBefore(imagePreviewContainer, chatContainer.querySelector('.input-container'));
    }
}

// Get modal elements
const privacyModal = document.getElementById('privacyModal');
const closeModalBtn = document. getElementById('closeModalBtn');
const confirmBtn = document.getElementById('confirmBtn');

// Handle attachment button click - show modal first
attachmentBtn.addEventListener('click', () => {
    showPrivacyModal();
});

// Show privacy modal
function showPrivacyModal() {
    privacyModal.classList.add('active');
}

// Hide privacy modal
function hidePrivacyModal() {
    privacyModal.classList.remove('active');
}

// Close modal with X button
closeModalBtn.addEventListener('click', () => {
    hidePrivacyModal();
});

// Close modal and open file picker with confirm button
confirmBtn.addEventListener('click', () => {
    hidePrivacyModal();
    // Open file picker after confirming
    fileInput.click();
});

// Close modal when clicking outside
privacyModal.addEventListener('click', (e) => {
    if (e.target === privacyModal) {
        hidePrivacyModal();
    }
});

// Close modal with Escape key  
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && privacyModal. classList.contains('active')) {
        hidePrivacyModal();
    }
});

// Handle file selection - THIS WAS MISSING
fileInput.addEventListener('change', (e) => {
    const files = Array.from(e.target.files);
    
    files.forEach(file => {
        if (file. type.startsWith('image/')) {
            const reader = new FileReader();
            
            reader. onload = (event) => {
                selectedImages.push({
                    file: file,
                    dataUrl: event.target. result,
                    name: file.name
                });
                updateImagePreviews();
            };
            
            reader.readAsDataURL(file);
        }
    });
    
    // Reset file input
    fileInput. value = '';
});

// Update image previews
function updateImagePreviews() {
    initImagePreviewContainer();
    
    if (selectedImages.length === 0) {
        imagePreviewContainer.style.display = 'none';
        return;
    }
    
    imagePreviewContainer.style.display = 'flex';
    imagePreviewContainer.innerHTML = '';
    
    selectedImages.forEach((image, index) => {
        const previewDiv = document.createElement('div');
        previewDiv.className = 'image-preview';
        
        const img = document.createElement('img');
        img.src = image.dataUrl;
        img.alt = image.name;
        
        const removeBtn = document.createElement('button');
        removeBtn. className = 'image-preview-remove';
        removeBtn.innerHTML = '×';
        removeBtn.onclick = () => removeImage(index);
        
        previewDiv. appendChild(img);
        previewDiv.appendChild(removeBtn);
        imagePreviewContainer.appendChild(previewDiv);
    });
}

// Remove image from selection
function removeImage(index) {
    selectedImages.splice(index, 1);
    updateImagePreviews();
}

// Handle new chat button click (sidebar + button)
newChatBtn.addEventListener('click', () => {
    if (confirm('Start a new chat?  This will refresh the page and clear the current conversation.')) {
        location.reload();
    }
});

// Create messages container (will be hidden initially)
let messagesContainer = null;

// Initialize messages container
function initMessagesContainer() {
    if (!messagesContainer) {
        messagesContainer = document.createElement('div');
        messagesContainer.className = 'messages-container';
        messagesContainer.style.cssText = `
            width: 100%;
            max-width:  700px;
            display:  flex;
            flex-direction:  column;
            gap: 16px;
            margin-bottom: 20px;
            max-height: 60vh;
            overflow-y: auto;
        `;
        chatContainer.insertBefore(messagesContainer, chatContainer.querySelector('.input-container'));
    }
}

// Listen for webcam events from answer page
function handleWebcamEvents(data) {
    if (data.type === 'webcam_frame') {
        // Display the received frame
        webcamDisplay.src = data.frame;
        if (! webcamDisplay.classList.contains('active')) {
            webcamDisplay.classList.add('active');
        }
    } else if (data.type === 'webcam_stopped') {
        webcamDisplay.classList.remove('active');
        webcamDisplay.src = '';
        console.log('Webcam stopped on answer page');
    }
}

// SINGLE channel.onmessage handler - handles ALL message types
channel.onmessage = (event) => {
    const data = event.data;
    
    if (data.type === 'answer') {
        receiveAnswer(data.answer, data.images || []);
    } else if (data.type === 'answer_page_ready') {
        console.log('Answer page is ready and listening! ');
    } else if (data.type === 'webcam_frame' || data.type === 'webcam_stopped') {
        handleWebcamEvents(data);
    }
};

// Function to add a message bubble
function addMessage(text, type, images = []) {
    initMessagesContainer();
    
    // Hide welcome title on first message
    if (welcomeTitle) {
        welcomeTitle.style.display = 'none';
    }
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.style.cssText = `
        padding: 12px 16px;
        border-radius: 16px;
        max-width:  80%;
        word-wrap: break-word;
        animation: slideIn 0.3s ease;
        ${type === 'question' ? `
            background-color: #eff6ff;
            border: 1px solid #dbeafe;
            align-self: flex-end;
            margin-left: auto;
        ` : type === 'status' ? `
            background-color: #f9f9f9;
            border:  1px solid #e5e5e5;
            align-self: flex-start;
        ` : `
            background-color: #f9f9f9;
            border: 1px solid #e5e5e5;
            align-self: flex-start;
        `}
    `;
    
    const textP = document.createElement('p');
    textP.style.cssText = `
        font-size: 15px;
        line-height: 1.5;
        color: var(--text-primary);
        margin: 0;
    `;
    textP.textContent = text;
    
    messageDiv.appendChild(textP);
    
    // Add images if present
    if (images && images.length > 0) {
        const imagesContainer = document.createElement('div');
        imagesContainer.className = 'message-images';
        
        images.forEach(image => {
            const img = document.createElement('img');
            img.src = image.dataUrl;
            img.alt = image. name;
            img.className = 'message-image';
            img.onclick = () => window.open(image.dataUrl, '_blank');
            imagesContainer.appendChild(img);
        });
        
        messageDiv.appendChild(imagesContainer);
    }
    
    const timeSpan = document.createElement('span');
    timeSpan.style.cssText = `
        font-size: 11px;
        color: var(--text-secondary);
        display: block;
        margin-top: 4px;
    `;
    timeSpan.textContent = new Date().toLocaleTimeString();
    
    messageDiv.appendChild(timeSpan);
    messagesContainer.appendChild(messageDiv);
    
    // Scroll to bottom
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Function to send question to answer page
function sendQuestion(question) {
    // Create message data
    const messageData = {
        text: question,
        images: selectedImages.map(img => ({
            dataUrl: img.dataUrl,
            name: img.name
        })),
        timestamp: Date.now()
    };
    
    // Display the question in the chat with images
    addMessage(question, 'question', messageData.images);
    
    // Send through BroadcastChannel
    channel.postMessage({
        type: 'question',
        question: question,
        images: messageData.images,
        timestamp: messageData.timestamp
    });
    
    // Show different status messages based on whether it's a question or statement
    if (question.trim().endsWith('?')) {
        addMessage('Waiting for answer... release the mouse to allow your chatbot to reply.', 'status');
    } else {
        addMessage('Your chatbot is thinking... release the mouse to let it reply.', 'status');
    }
    
    // Clear selected images after sending
    selectedImages = [];
    updateImagePreviews();
    
    console.log('Question sent:', question, 'with', messageData.images.length, 'images');
}

// Function to receive answer from answer page
function receiveAnswer(answer, images = []) {
    // Remove any "waiting" messages
    const statusMessages = messagesContainer.querySelectorAll('.message.status');
    statusMessages.forEach(msg => msg.remove());
    
    // Display the answer with images
    addMessage(answer, 'answer', images);
    
    // HIDE WEBCAM when answer is received
    webcamDisplay.classList.remove('active');
    webcamDisplay.src = '';
    
    console.log('Answer received:', answer, 'with', images ?  images.length : 0, 'images');
    console.log('Webcam hidden on index. html');
}

// Handle input focus animation
chatInput.addEventListener('focus', () => {
    chatInput. parentElement.style.transform = 'scale(1.01)';
});

chatInput.addEventListener('blur', () => {
    chatInput.parentElement. style.transform = 'scale(1)';
});

// Handle Enter key in input
chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && chatInput.value. trim() !== '') {
        handleMessageSubmit(chatInput.value);
        chatInput.value = '';
    }
});

// Handle message submission
function handleMessageSubmit(message) {
    // Allow sending if there's text OR images
    if (message.trim() === '' && selectedImages.length === 0) return;
    
    // If no text but has images, use a default message
    const messageText = message.trim() !== '' ? message : '📷 Image(s)';
    
    sendQuestion(messageText);
}

// Model selector click handler
modelSelector.addEventListener('click', () => {
    console.log('Model selector clicked');
    // Add dropdown logic here
});

// Add ripple effect to buttons
navBtns.forEach(btn => {
    btn.addEventListener('click', function(e) {
        const ripple = document.createElement('span');
        const rect = this. getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = e.clientX - rect.left - size / 2;
        const y = e.clientY - rect.top - size / 2;
        
        ripple.style.width = ripple.style.height = size + 'px';
        ripple.style.left = x + 'px';
        ripple.style.top = y + 'px';
        ripple. classList.add('ripple');
        
        this.appendChild(ripple);
        
        setTimeout(() => {
            ripple.remove();
        }, 600);
    });
});

// Add smooth scroll behavior
document. documentElement.style.scrollBehavior = 'smooth';

// Handle window resize
let resizeTimer;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
        console.log('Window resized');
    }, 250);
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + K to focus input
    if ((e.ctrlKey || e. metaKey) && e.key === 'k') {
        e.preventDefault();
        chatInput.focus();
    }
    
    // Escape to blur input
    if (e.key === 'Escape') {
        chatInput.blur();
    }
});

// Add CSS animation
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            opacity: 0;
            transform:  translateY(10px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
    
    .messages-container::-webkit-scrollbar {
        width: 8px;
    }
    
    . messages-container::-webkit-scrollbar-track {
        background:  transparent;
    }
    
    .messages-container::-webkit-scrollbar-thumb {
        background: #e5e5e5;
        border-radius: 4px;
    }
    
    .messages-container::-webkit-scrollbar-thumb:hover {
        background: #c4c4c4;
    }
`;
document.head.appendChild(style);

// Initialize
console.log('Chat interface initialized with BroadcastChannel');
console.log('Make sure to open answer. html in another tab!');

// Reset webcam display on page load
webcamDisplay.classList.remove('active');
webcamDisplay.src = '';
console.log('Webcam display reset on page load');