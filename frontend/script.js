 // State Management
        const appState = {
            currentContext: '',
            history: [],
            isLoading: false,
        };

        const API_ENDPOINT = "http://127.0.0.1:8000/predict";

        // DOM Elements
        const contextTextarea = document.getElementById('context');
        const questionInput = document.getElementById('question');
        const submitBtn = document.getElementById('submitBtn');
        const answerContainer = document.getElementById('answerContainer');
        const answerElement = document.getElementById('answer');
        const highlightedParagraph = document.getElementById('highlightedParagraph');
        const loadingState = document.getElementById('loadingState');
        const errorState = document.getElementById('errorState');
        const errorMessage = document.getElementById('errorMessage');
        const emptyState = document.getElementById('emptyState');
        const historySection = document.getElementById('historySection');
        const historyList = document.getElementById('historyList');
        const charCount = document.getElementById('charCount');
        const confidenceBadge = document.getElementById('confidenceBadge');
        const confidenceFill = document.getElementById('confidenceFill');
        const confidenceText = document.getElementById('confidenceText');

        // Character Count
        contextTextarea.addEventListener('input', () => {
            charCount.textContent = contextTextarea.value.length;
        });

        // Enter key
        questionInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !submitBtn.disabled) {
                getAnswer();
            }
        });

        // Get Answer
        async function getAnswer() {
            const context = contextTextarea.value.trim();
            const question = questionInput.value.trim();

            if (!context) {
                showError('Please enter a paragraph');
                return;
            }

            if (!question) {
                showError('Please enter a question');
                return;
            }

            if (context.length > 5000) {
                showError('Paragraph is too long (max 5000 characters)');
                return;
            }

            appState.currentContext = context;
            appState.isLoading = true;
            clearResults();
            showLoading();
            submitBtn.disabled = true;

            try {
                const response = await fetch(API_ENDPOINT, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ question, context })
                });

                if (!response.ok) throw new Error(`Server error: ${response.status}`);

                const data = await response.json();
                if (!data.answer) throw new Error('No answer found');

                displayAnswer(data, context, question);
                addToHistory(question, data.answer);
                questionInput.value = '';
                questionInput.focus();

            } catch (error) {
                console.error('Error:', error);
                let errorMsg = 'Failed to get answer. ';
                
                if (error.message.includes('Failed to fetch')) {
                    errorMsg += 'Check if FastAPI is running at http://127.0.0.1:8000';
                } else {
                    errorMsg += error.message;
                }
                
                showError(errorMsg);
            } finally {
                appState.isLoading = false;
                submitBtn.disabled = false;
            }
        }

        // Display Answer
        function displayAnswer(data, context, question) {
            hideAllStates();
            answerContainer.style.display = 'block';

            const answer = data.answer;
            const score = data.confidence !== undefined ? data.confidence : (data.score !== undefined ? data.score : 0);
            const confidencePercent = Math.max(0, Math.min(100, Math.round(score * 100)));

            confidenceBadge.textContent = `${confidencePercent}% Match`;
            confidenceFill.style.width = `${confidencePercent}%`;
            confidenceText.textContent = `${confidencePercent}%`;

            const highlightedText = highlightAnswer(context, answer);
            highlightedParagraph.innerHTML = `<p>${highlightedText}</p>`;
            answerElement.textContent = answer;

            animateScoreBar();
        }

        // Highlight Answer
        function highlightAnswer(text, answer) {
            const answerStart = text.indexOf(answer);
            if (answerStart === -1) return escapeHtml(text);

            const answerEnd = answerStart + answer.length;
            const before = text.substring(0, answerStart);
            const highlight = text.substring(answerStart, answerEnd);
            const after = text.substring(answerEnd);

            return escapeHtml(before) + 
                   '<span class="highlight">' + escapeHtml(highlight) + '</span>' + 
                   escapeHtml(after);
        }

        // Escape HTML
        function escapeHtml(text) {
            const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
            return text.replace(/[&<>"']/g, m => map[m]);
        }

        // Animate Score
        function animateScoreBar() {
            const width = confidenceFill.style.width;
            confidenceFill.style.width = '0';
            setTimeout(() => { confidenceFill.style.width = width; }, 100);
        }

        // History
        function addToHistory(question, answer) {
            appState.history.unshift({ id: Date.now(), question, answer });
            if (appState.history.length > 10) appState.history.pop();
            updateHistoryDisplay();
            historySection.style.display = appState.history.length > 0 ? 'block' : 'none';
        }

        function updateHistoryDisplay() {
            historyList.innerHTML = '';
            appState.history.forEach(item => {
                const el = document.createElement('div');
                el.className = 'history-item';
                el.innerHTML = `
                    <div class="history-question">${escapeHtml(item.question)}</div>
                    <div class="history-answer">${escapeHtml(item.answer.substring(0, 80))}${item.answer.length > 80 ? '...' : ''}</div>
                `;
                el.addEventListener('click', () => {
                    questionInput.value = item.question;
                    questionInput.focus();
                });
                historyList.appendChild(el);
            });
        }

        // UI Functions
        function resetQuestion() {
            questionInput.value = '';
            questionInput.focus();
            clearResults();
        }

        function clearResults() {
            answerContainer.style.display = 'none';
            loadingState.style.display = 'none';
            errorState.style.display = 'none';
        }

        function showLoading() {
            hideAllStates();
            loadingState.style.display = 'flex';
        }

        function showError(message) {
            hideAllStates();
            errorState.style.display = 'flex';
            errorMessage.textContent = message;
        }

        function hideAllStates() {
            answerContainer.style.display = 'none';
            loadingState.style.display = 'none';
            errorState.style.display = 'none';
            emptyState.style.display = 'none';
        }

        function showEmpty() {
            hideAllStates();
            emptyState.style.display = 'flex';
        }

        // Initialize
        window.addEventListener('load', () => { showEmpty(); });
        window.appState = appState;