// DOM Elements
const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

// Conversation history
let conversation = [];

// Event listener for form submission
form.addEventListener('submit', handleFormSubmit);

/**
 * Handles form submission
 */
async function handleFormSubmit(e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  // Add user message to UI and conversation history
  appendMessage('user', userMessage);
  conversation.push({
    role: 'user',
    text: userMessage
  });

  // Clear input field
  input.value = '';
  input.focus();

  // Show loading animation
  const loadingElement = appendMessage('bot', 'loading');

  try {
    // Send request to backend
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ conversation })
    });

    // Check if response is OK
    if (!response.ok) {
      throw new Error(`Server error: ${response.status}`);
    }

    // Parse response JSON
    const data = await response.json();

    // Validate response structure
    if (!data.result) {
      throw new Error('No result received from server');
    }

    // Replace loading message with actual response (formatted markdown)
    const aiResponse = data.result.trim();
    updateMessage(loadingElement, aiResponse, true);

    // Add AI response to conversation history
    conversation.push({
      role: 'model',
      text: aiResponse
    });

  } catch (error) {
    // Log error for debugging
    console.error('Error:', error);

    // Determine appropriate error message
    let errorMessage = 'Failed to get response from server.';
    if (error instanceof TypeError) {
      errorMessage = 'Network error. Please check your connection.';
    }

    // Replace loading message with error message
    updateMessage(loadingElement, errorMessage, false);
  }
}

/**
 * Appends a message to the chat box
 * @param {string} sender - 'user' or 'bot'
 * @param {string} text - Message text or 'loading' for animation
 * @returns {HTMLElement} - The created message element
 */
function appendMessage(sender, text) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);

  if (text === 'loading') {
    // Create loading animation
    msg.classList.add('loading-animation');
    msg.innerHTML = '<span></span><span></span><span></span>';
  } else {
    msg.textContent = text;
  }

  chatBox.appendChild(msg);

  // Auto-scroll to bottom
  chatBox.scrollTop = chatBox.scrollHeight;

  return msg;
}

/**
 * Converts markdown text to HTML
 * @param {string} text - Markdown text
 * @returns {string} - HTML string
 */
function markdownToHtml(text) {
  let html = text;

  // Convert --- to <hr>
  html = html.replace(/^---$/gm, '<hr>');

  // Convert ## Heading to <h3>
  html = html.replace(/^## (.+?)$/gm, '<h3>$1</h3>');

  // Convert # Heading to <h2>
  html = html.replace(/^# (.+?)$/gm, '<h2>$1</h2>');

  // Convert **bold** to <strong>bold</strong>
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

  // Convert *italic* to <em>italic</em>
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

  // Convert numbered list items: 1. item → <li>item</li>
  html = html.replace(/^\d+\.\s+(.+?)$/gm, '<li>$1</li>');

  // Wrap consecutive <li> in <ol>
  html = html.replace(/(<li>.*?<\/li>)/s, '<ol>$1</ol>');

  // Clean up multiple <ol> tags
  html = html.replace(/<\/ol>\s*<ol>/g, '');

  // Convert line breaks to <br>
  html = html.replace(/\n\n/g, '</p><p>');
  html = html.replace(/\n/g, '<br>');

  // Wrap paragraphs
  if (!html.includes('<p>')) {
    html = '<p>' + html + '</p>';
  }

  return html;
}

/**
 * Updates an existing message element
 * @param {HTMLElement} element - The message element to update
 * @param {string} newText - New text content
 * @param {boolean} isMarkdown - Whether to parse as markdown
 */
function updateMessage(element, newText, isMarkdown = true) {
  element.classList.remove('loading-animation');

  if (isMarkdown) {
    element.innerHTML = markdownToHtml(newText);
  } else {
    element.textContent = newText;
  }

  chatBox.scrollTop = chatBox.scrollHeight;
}
