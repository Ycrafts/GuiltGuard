import { IAIProvider } from './IAIProvider';

export class GeminiProvider implements IAIProvider {
    private backendUrl: string;

    constructor(backendUrl: string = 'https://vercel-backend-five-blond.vercel.app/api/generate') {
        this.backendUrl = backendUrl;
    }

    async isAvailable(): Promise<boolean> {
        // Always available since we have backend
        return true;
    }

    async generate(prompt: string): Promise<string> {
        try {
            console.log('[GeminiProvider] Calling backend:', this.backendUrl);

            const response = await fetch(this.backendUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ prompt }),
            });

            console.log('[GeminiProvider] Response status:', response.status);
            console.log('[GeminiProvider] Response headers:', response.headers.get('content-type'));

            // Get response text first to see what we're getting
            const responseText = await response.text();
            console.log('[GeminiProvider] Response text (first 200 chars):', responseText.substring(0, 200));

            if (!response.ok) {
                console.error('[GeminiProvider] Backend error. Status:', response.status);
                console.error('[GeminiProvider] Response:', responseText);
                throw new Error(`Backend returned ${response.status}: ${responseText.substring(0, 100)}`);
            }

            // Try to parse JSON
            let data: { success: boolean; response: string };
            try {
                data = JSON.parse(responseText);
            } catch (parseError) {
                console.error('[GeminiProvider] Failed to parse JSON:', parseError);
                console.error('[GeminiProvider] Raw response:', responseText);
                throw new Error('Backend returned invalid JSON');
            }

            if (!data.success || !data.response) {
                throw new Error('Invalid response from backend');
            }

            console.log('[GeminiProvider] Successfully generated response');
            return data.response;

        } catch (error) {
            console.error('[GeminiProvider] Error:', error);
            throw error;
        }
    }

    getName(): string {
        return 'Gemini AI';
    }
}
