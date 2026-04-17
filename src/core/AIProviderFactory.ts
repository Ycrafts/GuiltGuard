import { IAIProvider } from '../providers/IAIProvider';
import { GeminiProvider } from '../providers/GeminiProvider';
import { FallbackProvider } from '../providers/FallbackProvider';

export class AIProviderFactory {
    private geminiProvider: GeminiProvider;
    private fallbackProvider: FallbackProvider;
    private selectedProvider: IAIProvider | null = null;

    constructor() {
        this.geminiProvider = new GeminiProvider();
        this.fallbackProvider = new FallbackProvider();
    }

    /**
     * Get the best available AI provider
     * Priority: Gemini AI > Fallback Templates
     */
    async getProvider(): Promise<IAIProvider> {
        // Return cached provider if already selected
        if (this.selectedProvider) {
            return this.selectedProvider;
        }

        // Try Gemini AI first
        if (await this.geminiProvider.isAvailable()) {
            console.log('[GuiltGuard] Using Gemini AI');
            this.selectedProvider = this.geminiProvider;
            return this.geminiProvider;
        }

        // Fallback to templates
        console.log('[GuiltGuard] Using template fallback');
        this.selectedProvider = this.fallbackProvider;
        return this.fallbackProvider;
    }

    /**
     * Force re-detection of providers (useful for testing)
     */
    async redetect(): Promise<IAIProvider> {
        this.selectedProvider = null;
        return this.getProvider();
    }

    /**
     * Get the name of the currently selected provider
     */
    getProviderName(): string {
        return this.selectedProvider?.getName() || 'None';
    }
}
