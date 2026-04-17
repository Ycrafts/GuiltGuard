import * as vscode from 'vscode';

export interface AIActivityEvent {
    type: 'started' | 'finished';
    estimatedDuration: number; // in seconds
    taskComplexity: 'simple' | 'medium' | 'complex';
    userPrompt?: string;
}

export class AIActivityDetector {
    private isAIGenerating = false;
    private generationStartTime = 0;
    private changeVelocityWindow: number[] = [];
    private lastChangeTime = 0;
    private rapidChangesCount = 0;
    private onActivityCallback?: (event: AIActivityEvent) => void;

    // Thresholds
    private readonly VELOCITY_THRESHOLD = 500; // chars per second (AI-like speed)
    private readonly RAPID_CHANGE_WINDOW = 2000; // 2 seconds
    private readonly MIN_GENERATION_TIME = 30; // 30 seconds minimum to show questions
    private readonly COMPLEX_TASK_INDICATORS = [
        'implement',
        'create',
        'build',
        'refactor',
        'add feature',
        'generate',
        'write',
        'develop'
    ];

    constructor() {
        this.setupDetectors();
    }

    /**
     * Register callback for AI activity events
     */
    onActivity(callback: (event: AIActivityEvent) => void): void {
        this.onActivityCallback = callback;
    }

    /**
     * Setup all detection mechanisms
     */
    private setupDetectors(): void {
        // Method 1: Monitor file changes for AI-like velocity
        this.setupFileChangeDetector();

        // Method 2: Monitor Cursor output channels
        this.setupOutputChannelDetector();

        // Method 3: Monitor terminal for AI activity
        this.setupTerminalDetector();

        // Method 4: Monitor workspace state changes
        this.setupWorkspaceDetector();

        // Method 5: Monitor file creation (Cursor Composer creates new files)
        this.setupFileCreationDetector();
    }

    /**
     * Method 1: Detect AI by file change velocity
     * AI generates code much faster than humans type
     */
    private setupFileChangeDetector(): void {
        vscode.workspace.onDidChangeTextDocument((event) => {
            if (event.document.uri.scheme !== 'file') {
                return; // Ignore non-file documents
            }

            const now = Date.now();
            const timeDelta = (now - this.lastChangeTime) / 1000; // seconds
            this.lastChangeTime = now;

            // Calculate total characters changed
            let totalChars = 0;
            for (const change of event.contentChanges) {
                totalChars += change.text.length;
            }

            // Calculate velocity (chars per second)
            const velocity = timeDelta > 0 ? totalChars / timeDelta : 0;

            console.log('[AIDetector] Change velocity:', velocity, 'chars/sec');

            // Track rapid changes
            if (velocity > this.VELOCITY_THRESHOLD) {
                this.rapidChangesCount++;
                console.log('[AIDetector] Rapid change detected! Count:', this.rapidChangesCount);

                // If we see 3+ rapid changes in quick succession, AI is likely generating
                if (this.rapidChangesCount >= 3 && !this.isAIGenerating) {
                    this.onAIGenerationStarted('medium', totalChars);
                }
            } else {
                // Reset counter if changes slow down
                if (now - this.lastChangeTime > this.RAPID_CHANGE_WINDOW) {
                    this.rapidChangesCount = 0;
                }
            }

            // Track velocity over time window
            this.changeVelocityWindow.push(velocity);
            if (this.changeVelocityWindow.length > 10) {
                this.changeVelocityWindow.shift();
            }
        });

        // Detect when changes stop (AI finished)
        setInterval(() => {
            if (this.isAIGenerating) {
                const timeSinceLastChange = Date.now() - this.lastChangeTime;

                // If no changes for 3 seconds, AI likely finished
                if (timeSinceLastChange > 3000) {
                    this.onAIGenerationFinished();
                }
            }
        }, 1000);
    }

    /**
     * Method 2: Monitor Cursor's output channels
     * Look for AI activity indicators
     */
    private setupOutputChannelDetector(): void {
        // Try to find Cursor-related output channels
        const checkOutputChannels = () => {
            try {
                // Note: VS Code doesn't expose a direct API to read output channels
                // This is a limitation we'll work around with other methods
                console.log('[AIDetector] Output channel monitoring active');
            } catch (error) {
                console.error('[AIDetector] Error setting up output channel detector:', error);
            }
        };

        checkOutputChannels();
    }

    /**
     * Method 3: Monitor terminal for AI activity
     * Look for "Generating..." or similar indicators
     */
    private setupTerminalDetector(): void {
        vscode.window.onDidOpenTerminal((terminal) => {
            console.log('[AIDetector] Terminal opened:', terminal.name);

            // Check if it's a Cursor AI terminal
            if (terminal.name.toLowerCase().includes('cursor') ||
                terminal.name.toLowerCase().includes('ai')) {
                console.log('[AIDetector] Cursor AI terminal detected');
            }
        });

        // Monitor active terminal changes
        vscode.window.onDidChangeActiveTerminal((terminal) => {
            if (terminal) {
                console.log('[AIDetector] Active terminal changed:', terminal.name);
            }
        });
    }

    /**
     * Method 4: Monitor workspace for multi-file changes
     * Complex AI tasks often modify multiple files
     */
    private setupWorkspaceDetector(): void {
        const recentFileChanges = new Map<string, number>();
        const MULTI_FILE_WINDOW = 5000; // 5 seconds

        vscode.workspace.onDidChangeTextDocument((event) => {
            const filePath = event.document.uri.fsPath;
            const now = Date.now();

            recentFileChanges.set(filePath, now);

            // Clean old entries
            for (const [path, time] of recentFileChanges.entries()) {
                if (now - time > MULTI_FILE_WINDOW) {
                    recentFileChanges.delete(path);
                }
            }

            // If multiple files changed recently, likely AI
            if (recentFileChanges.size >= 3 && !this.isAIGenerating) {
                console.log('[AIDetector] Multi-file changes detected:', recentFileChanges.size, 'files');
                this.onAIGenerationStarted('complex', 0);
            }
        });
    }

    /**
     * Method 5: Monitor file creation (Cursor Composer creates new files)
     * This is KEY for detecting Cursor Composer activity
     */
    private setupFileCreationDetector(): void {
        const recentCreations = new Map<string, number>();
        const CREATION_WINDOW = 10000; // 10 seconds

        // Monitor file creation
        vscode.workspace.onDidCreateFiles((event) => {
            const now = Date.now();

            console.log('[AIDetector] 📁 Files created:', event.files.length);

            for (const file of event.files) {
                console.log('[AIDetector] Created:', file.fsPath);
                recentCreations.set(file.fsPath, now);
            }

            // Clean old entries
            for (const [path, time] of recentCreations.entries()) {
                if (now - time > CREATION_WINDOW) {
                    recentCreations.delete(path);
                }
            }

            // If 2+ files created in 10 seconds, AI is generating
            if (recentCreations.size >= 2 && !this.isAIGenerating) {
                console.log('[AIDetector] 🚀 Multiple file creations detected! AI is generating!');
                this.onAIGenerationStarted('complex', 0);
            }
            // Even single file creation might be AI (Cursor Composer)
            else if (event.files.length >= 1 && !this.isAIGenerating) {
                console.log('[AIDetector] 🤖 File creation detected, likely Cursor Composer');
                // Wait a bit to see if more files are created
                setTimeout(() => {
                    if (!this.isAIGenerating && recentCreations.size >= 1) {
                        console.log('[AIDetector] 🚀 Triggering AI detection from file creation');
                        this.onAIGenerationStarted('medium', 0);
                    }
                }, 2000); // Wait 2 seconds
            }
        });

        // Also monitor when files are opened (Cursor opens files it creates)
        vscode.workspace.onDidOpenTextDocument((document) => {
            if (document.uri.scheme === 'file') {
                // Check if this file was just created
                if (recentCreations.has(document.uri.fsPath)) {
                    console.log('[AIDetector] 📖 Opened recently created file:', document.uri.fsPath);

                    // If file has content immediately, AI generated it
                    if (document.getText().length > 100) {
                        console.log('[AIDetector] 🤖 File has content, AI generated it!');
                        if (!this.isAIGenerating) {
                            this.onAIGenerationStarted('medium', document.getText().length);
                        }
                    }
                }
            }
        });
    }

    /**
     * Called when AI generation is detected
     */
    private onAIGenerationStarted(complexity: 'simple' | 'medium' | 'complex', charsChanged: number): void {
        if (this.isAIGenerating) {
            return; // Already generating
        }

        this.isAIGenerating = true;
        this.generationStartTime = Date.now();

        // Estimate duration based on complexity and chars changed
        let estimatedDuration = 30; // default 30 seconds

        if (complexity === 'complex') {
            estimatedDuration = 120; // 2 minutes
        } else if (complexity === 'medium') {
            estimatedDuration = 60; // 1 minute
        } else if (charsChanged > 1000) {
            estimatedDuration = 90; // 1.5 minutes for large changes
        }

        console.log('[AIDetector] 🤖 AI generation STARTED');
        console.log('[AIDetector] Complexity:', complexity);
        console.log('[AIDetector] Estimated duration:', estimatedDuration, 'seconds');

        // Notify callback
        if (this.onActivityCallback) {
            this.onActivityCallback({
                type: 'started',
                estimatedDuration,
                taskComplexity: complexity
            });
        }
    }

    /**
     * Called when AI generation finishes
     */
    private onAIGenerationFinished(): void {
        if (!this.isAIGenerating) {
            return;
        }

        const duration = (Date.now() - this.generationStartTime) / 1000;

        console.log('[AIDetector] ✅ AI generation FINISHED');
        console.log('[AIDetector] Actual duration:', duration, 'seconds');

        this.isAIGenerating = false;
        this.rapidChangesCount = 0;
        this.changeVelocityWindow = [];

        // Notify callback
        if (this.onActivityCallback) {
            this.onActivityCallback({
                type: 'finished',
                estimatedDuration: 0,
                taskComplexity: 'simple'
            });
        }
    }

    /**
     * Analyze user prompt to determine task complexity
     */
    private analyzePromptComplexity(prompt: string): 'simple' | 'medium' | 'complex' {
        const lowerPrompt = prompt.toLowerCase();

        // Check for complex task indicators
        for (const indicator of this.COMPLEX_TASK_INDICATORS) {
            if (lowerPrompt.includes(indicator)) {
                return 'complex';
            }
        }

        // Check for medium complexity (multiple steps)
        if (lowerPrompt.includes('and') || lowerPrompt.includes('also') || lowerPrompt.split(' ').length > 10) {
            return 'medium';
        }

        return 'simple';
    }

    /**
     * Check if AI is currently generating
     */
    isGenerating(): boolean {
        return this.isAIGenerating;
    }

    /**
     * Get current generation duration
     */
    getGenerationDuration(): number {
        if (!this.isAIGenerating) {
            return 0;
        }
        return (Date.now() - this.generationStartTime) / 1000;
    }

    /**
     * Manually trigger AI detection (for testing)
     */
    manualTrigger(complexity: 'simple' | 'medium' | 'complex' = 'medium'): void {
        this.onAIGenerationStarted(complexity, 0);
    }

    /**
     * Reset detector state
     */
    reset(): void {
        this.isAIGenerating = false;
        this.rapidChangesCount = 0;
        this.changeVelocityWindow = [];
        this.generationStartTime = 0;
    }
}
