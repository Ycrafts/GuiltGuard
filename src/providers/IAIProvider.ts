// AI Provider interface - all providers implement this

export interface IAIProvider {
    /**
     * Check if this provider is available in the current environment
     */
    isAvailable(): Promise<boolean>;

    /**
     * Generate a response from the AI
     * @param prompt The prompt to send to the AI
     * @returns The AI's response as a string
     */
    generate(prompt: string): Promise<string>;

    /**
     * Get the name of this provider (for logging/debugging)
     */
    getName(): string;
}
