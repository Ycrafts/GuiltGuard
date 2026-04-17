import * as vscode from 'vscode';
import { Challenge } from '../types';
import { CodeEvaluator } from '../core/CodeEvaluator';

export class ChallengePanel {
    private panel: vscode.WebviewPanel | undefined;
    private currentChallenges: Challenge[] = [];
    private currentIndex = 0;
    private onAnswerCallback?: (correct: boolean) => void;

    constructor(
        private context: vscode.ExtensionContext,
        private codeEvaluator: CodeEvaluator
    ) { }

    show(challenges: Challenge[], onAnswer?: (correct: boolean) => void) {
        this.currentChallenges = challenges;
        this.currentIndex = 0;
        this.onAnswerCallback = onAnswer;

        if (this.panel) {
            this.panel.reveal(vscode.ViewColumn.Beside);
        } else {
            this.panel = vscode.window.createWebviewPanel(
                'guiltguardChallenge',
                'GuiltGuard Challenge',
                vscode.ViewColumn.Beside,
                {
                    enableScripts: true,
                    retainContextWhenHidden: true
                }
            );

            this.panel.onDidDispose(() => {
                this.panel = undefined;
            });

            this.panel.webview.onDidReceiveMessage(
                message => this.handleMessage(message),
                undefined,
                this.context.subscriptions
            );
        }

        this.updateWebview();
    }

    private handleMessage(message: { command: string; answer?: number; code?: string }) {
        const challenge = this.currentChallenges[this.currentIndex];

        switch (message.command) {
            case 'answer':
                if (message.answer !== undefined) {
                    this.checkAnswer(message.answer);
                }
                break;
            case 'submitCode':
                if (message.code !== undefined && challenge) {
                    this.checkCodeAnswer(message.code, challenge);
                }
                break;
            case 'gotIt':
                this.nextChallenge();
                break;
            case 'skip':
                this.nextChallenge();
                break;
            case 'close':
                this.panel?.dispose();
                break;
        }
    }

    private checkAnswer(userAnswer: number) {
        const challenge = this.currentChallenges[this.currentIndex];
        const isCorrect = userAnswer === challenge.correctAnswer;

        this.panel?.webview.postMessage({
            command: 'feedback',
            correct: isCorrect,
            explanation: challenge.explanation
        });

        this.onAnswerCallback?.(isCorrect);
    }

    private async checkCodeAnswer(code: string, challenge: Challenge) {
        // Show loading state
        this.panel?.webview.postMessage({
            command: 'evaluating',
            message: 'Evaluating your code...'
        });

        try {
            // Use AI to evaluate the code
            const evaluation = await this.codeEvaluator.evaluate(
                code,
                challenge.codePrompt || challenge.question,
                'javascript', // TODO: Detect language from context
                challenge.starterCode
            );

            // Send detailed feedback with score and solution
            this.panel?.webview.postMessage({
                command: 'codeEvaluation',
                score: evaluation.score,
                feedback: evaluation.feedback,
                strengths: evaluation.strengths,
                improvements: evaluation.improvements,
                hints: evaluation.hints,
                fullSolution: evaluation.fullSolution,
                correct: evaluation.score >= 70 // Consider 70+ as passing
            });

            this.onAnswerCallback?.(evaluation.score >= 70);
        } catch (error) {
            console.error('[ChallengePanel] Code evaluation failed:', error);

            // Fallback to basic validation
            const starterCode = (challenge.starterCode || '// Write your code here\n').trim();
            const submittedCode = code.trim();
            const codeChanged = submittedCode !== starterCode &&
                submittedCode.replace(/\s+/g, '') !== starterCode.replace(/\s+/g, '');

            this.panel?.webview.postMessage({
                command: 'feedback',
                correct: codeChanged,
                explanation: codeChanged
                    ? `Code submitted! ${challenge.explanation}`
                    : 'You need to modify the starter code!'
            });

            this.onAnswerCallback?.(codeChanged);
        }
    }

    private nextChallenge() {
        this.currentIndex++;
        if (this.currentIndex >= this.currentChallenges.length) {
            this.panel?.dispose();
            vscode.window.showInformationMessage('🎉 All challenges completed!');
        } else {
            this.updateWebview();
        }
    }

    private updateWebview() {
        if (!this.panel) return;

        const challenge = this.currentChallenges[this.currentIndex];
        this.panel.webview.html = this.getWebviewContent(challenge);
    }

    private getWebviewContent(challenge: Challenge): string {
        const isCodeChallenge = challenge.type === 'code';
        const progress = `${this.currentIndex + 1}/${this.currentChallenges.length}`;

        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>GuiltGuard Challenge</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: var(--vscode-font-family);
            padding: 24px;
            color: var(--vscode-foreground);
            background: var(--vscode-editor-background);
            line-height: 1.6;
        }

        .container {
            max-width: 700px;
            margin: 0 auto;
        }

        .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 24px;
            padding-bottom: 16px;
            border-bottom: 1px solid var(--vscode-panel-border);
        }

        .badge {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 6px 12px;
            border-radius: 6px;
            font-size: 12px;
            font-weight: 600;
            background: var(--vscode-badge-background);
            color: var(--vscode-badge-foreground);
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        .progress {
            font-size: 13px;
            color: var(--vscode-descriptionForeground);
            font-weight: 500;
        }

        .question {
            font-size: 18px;
            font-weight: 500;
            margin-bottom: 24px;
            line-height: 1.5;
            color: var(--vscode-editor-foreground);
        }

        /* Multiple Choice Styles */
        .options {
            display: flex;
            flex-direction: column;
            gap: 12px;
            margin-bottom: 24px;
        }

        .option-btn {
            padding: 16px 20px;
            background: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
            border: 2px solid transparent;
            border-radius: 8px;
            cursor: pointer;
            text-align: left;
            font-size: 14px;
            transition: all 0.2s;
            position: relative;
        }

        .option-btn:hover {
            background: var(--vscode-button-secondaryHoverBackground);
            border-color: var(--vscode-focusBorder);
            transform: translateX(4px);
        }

        .option-btn:active {
            transform: translateX(2px);
        }

        /* Code Challenge Styles */
        .code-prompt {
            margin-bottom: 16px;
            padding: 12px 16px;
            background: var(--vscode-textBlockQuote-background);
            border-left: 3px solid var(--vscode-textLink-foreground);
            border-radius: 4px;
            font-size: 14px;
            line-height: 1.5;
        }

        .code-prompt strong {
            color: var(--vscode-textLink-foreground);
            font-weight: 600;
        }

        .code-editor {
            margin-bottom: 24px;
        }

        .code-editor textarea {
            width: 100%;
            min-height: 200px;
            padding: 16px;
            background: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border);
            border-radius: 8px;
            font-family: var(--vscode-editor-font-family);
            font-size: 14px;
            resize: vertical;
            line-height: 1.5;
        }

        .code-editor textarea:focus {
            outline: none;
            border-color: var(--vscode-focusBorder);
        }

        .submit-btn {
            padding: 12px 24px;
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            border-radius: 6px;
            cursor: pointer;
            font-size: 14px;
            font-weight: 500;
            transition: background 0.2s;
        }

        .submit-btn:hover {
            background: var(--vscode-button-hoverBackground);
        }

        /* Feedback */
        .feedback {
            margin-top: 20px;
            padding: 16px 20px;
            border-radius: 8px;
            display: none;
            animation: slideIn 0.3s ease;
        }

        @keyframes slideIn {
            from {
                opacity: 0;
                transform: translateY(-10px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }

        .feedback.correct {
            background: rgba(40, 167, 69, 0.15);
            border: 1px solid rgba(40, 167, 69, 0.5);
            color: #4ade80;
        }

        .feedback.incorrect {
            background: rgba(220, 53, 69, 0.15);
            border: 1px solid rgba(220, 53, 69, 0.5);
            color: #f87171;
        }

        .feedback.evaluating {
            background: rgba(59, 130, 246, 0.15);
            border: 1px solid rgba(59, 130, 246, 0.5);
            color: #60a5fa;
        }

        .feedback-icon {
            font-size: 20px;
            margin-right: 8px;
        }

        /* Evaluation Details */
        .evaluation-header {
            display: flex;
            align-items: center;
            gap: 12px;
            margin-bottom: 12px;
            font-size: 16px;
            font-weight: 600;
        }

        .score-badge {
            padding: 4px 12px;
            background: var(--vscode-badge-background);
            color: var(--vscode-badge-foreground);
            border-radius: 12px;
            font-size: 14px;
            font-weight: 700;
        }

        .evaluation-feedback {
            margin-bottom: 16px;
            font-size: 14px;
            line-height: 1.5;
        }

        .evaluation-section {
            margin-top: 12px;
            padding: 12px;
            background: var(--vscode-textBlockQuote-background);
            border-left: 3px solid var(--vscode-textLink-foreground);
            border-radius: 4px;
        }

        .evaluation-section strong {
            display: block;
            margin-bottom: 8px;
            color: var(--vscode-textLink-foreground);
            font-size: 13px;
        }

        .evaluation-section ul {
            margin: 0;
            padding-left: 20px;
            list-style: disc;
        }

        .evaluation-section li {
            margin: 4px 0;
            font-size: 13px;
            line-height: 1.4;
        }

        .solution-section {
            border-left-color: #fbbf24;
        }

        .solution-section pre {
            margin: 8px 0 0 0;
            padding: 12px;
            background: var(--vscode-editor-background);
            border-radius: 4px;
            overflow-x: auto;
        }

        .solution-section code {
            font-family: var(--vscode-editor-font-family);
            font-size: 13px;
            line-height: 1.5;
            color: var(--vscode-editor-foreground);
        }

        .got-it-btn {
            margin-top: 16px;
            padding: 10px 24px;
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            border-radius: 6px;
            cursor: pointer;
            font-size: 14px;
            font-weight: 500;
            transition: background 0.2s;
            display: none;
        }

        .got-it-btn:hover {
            background: var(--vscode-button-hoverBackground);
        }

        .got-it-btn.show {
            display: inline-block;
        }

        /* Actions */
        .actions {
            display: flex;
            gap: 12px;
            margin-top: 24px;
        }

        .action-btn {
            padding: 10px 20px;
            background: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
            border: none;
            border-radius: 6px;
            cursor: pointer;
            font-size: 13px;
            transition: background 0.2s;
        }

        .action-btn:hover {
            background: var(--vscode-button-secondaryHoverBackground);
        }

        .difficulty-indicator {
            display: inline-block;
            width: 8px;
            height: 8px;
            border-radius: 50%;
            margin-left: 8px;
        }

        .difficulty-beginner { background: #4ade80; }
        .difficulty-intermediate { background: #fbbf24; }
        .difficulty-advanced { background: #f87171; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="badge">
                ${challenge.type.toUpperCase()}
                <span class="difficulty-indicator difficulty-${challenge.difficulty}"></span>
            </div>
            <div class="progress">${progress}</div>
        </div>

        <div class="question">${challenge.question}</div>

        ${isCodeChallenge ? this.getCodeChallengeHTML(challenge) : this.getMultipleChoiceHTML(challenge)}

        <div class="feedback" id="feedback"></div>
        <button class="got-it-btn" id="gotItBtn" onclick="gotIt()">Got it! Next →</button>

        <div class="actions">
            <button class="action-btn" onclick="skip()">Skip</button>
            <button class="action-btn" onclick="close()">Close</button>
        </div>
    </div>

    <script>
        const vscode = acquireVsCodeApi();

        function answer(index) {
            vscode.postMessage({ command: 'answer', answer: index });
            // Disable all option buttons after answering
            const buttons = document.querySelectorAll('.option-btn');
            buttons.forEach(btn => btn.disabled = true);
        }

        function submitCode() {
            const code = document.getElementById('codeInput').value;
            vscode.postMessage({ command: 'submitCode', code: code });
        }

        function gotIt() {
            vscode.postMessage({ command: 'gotIt' });
        }

        function skip() {
            vscode.postMessage({ command: 'skip' });
        }

        function close() {
            vscode.postMessage({ command: 'close' });
        }

        window.addEventListener('message', event => {
            const message = event.data;
            
            if (message.command === 'evaluating') {
                // Show loading state
                const feedback = document.getElementById('feedback');
                if (feedback) {
                    feedback.style.display = 'block';
                    feedback.className = 'feedback evaluating';
                    feedback.innerHTML = '<span class="feedback-icon">⏳</span>' + message.message;
                }
            }
            else if (message.command === 'codeEvaluation') {
                const feedback = document.getElementById('feedback');
                const gotItBtn = document.getElementById('gotItBtn');
                
                feedback.style.display = 'block';
                feedback.className = 'feedback ' + (message.correct ? 'correct' : 'incorrect');
                
                // Build detailed feedback HTML
                let html = '<div class="evaluation-header">';
                html += '<span class="feedback-icon">' + (message.correct ? '✓' : '✗') + '</span>';
                html += '<span class="score-badge">Score: ' + message.score + '%</span>';
                html += '</div>';
                
                html += '<div class="evaluation-feedback">' + message.feedback + '</div>';
                
                if (message.strengths && message.strengths.length > 0) {
                    html += '<div class="evaluation-section"><strong>✓ Strengths:</strong><ul>';
                    message.strengths.forEach(s => html += '<li>' + s + '</li>');
                    html += '</ul></div>';
                }
                
                if (message.improvements && message.improvements.length > 0) {
                    html += '<div class="evaluation-section"><strong>⚠ Improvements:</strong><ul>';
                    message.improvements.forEach(i => html += '<li>' + i + '</li>');
                    html += '</ul></div>';
                }
                
                if (message.hints && message.hints.length > 0) {
                    html += '<div class="evaluation-section"><strong>💡 Hints:</strong><ul>';
                    message.hints.forEach(h => html += '<li>' + h + '</li>');
                    html += '</ul></div>';
                }
                
                if (message.fullSolution) {
                    html += '<div class="evaluation-section solution-section">';
                    html += '<strong>✨ Correct Solution:</strong>';
                    html += '<pre><code>' + message.fullSolution + '</code></pre>';
                    html += '</div>';
                }
                
                feedback.innerHTML = html;
                
                // Show "Got it" button
                gotItBtn.classList.add('show');
            }
            else if (message.command === 'feedback') {
                const feedback = document.getElementById('feedback');
                const gotItBtn = document.getElementById('gotItBtn');
                
                feedback.style.display = 'block';
                feedback.className = 'feedback ' + (message.correct ? 'correct' : 'incorrect');
                feedback.innerHTML = 
                    '<span class="feedback-icon">' + (message.correct ? '✓' : '✗') + '</span>' +
                    (message.correct ? 'Correct! ' : 'Not quite. ') + message.explanation;
                
                // Show "Got it" button
                gotItBtn.classList.add('show');
            }
        });
    </script>
</body>
</html>`;
    }

    private getMultipleChoiceHTML(challenge: Challenge): string {
        return `
            <div class="options">
                ${challenge.options?.map((opt, i) => `
                    <button class="option-btn" onclick="answer(${i})">
                        ${opt}
                    </button>
                `).join('') || ''}
            </div>
        `;
    }

    private getCodeChallengeHTML(challenge: Challenge): string {
        const starterCode = challenge.starterCode || '// Write your code here\n';
        const codePrompt = challenge.codePrompt || challenge.question;

        return `
            <div class="code-prompt">
                <strong>Task:</strong> ${codePrompt}
            </div>
            <div class="code-editor">
                <textarea id="codeInput" placeholder="Write your code here...">${starterCode}</textarea>
            </div>
            <button class="submit-btn" onclick="submitCode()">Submit Code</button>
        `;
    }
}
