import * as vscode from 'vscode';
import { IAIProvider } from './IAIProvider';

export class CursorAIProvider implements IAIProvider {
    async isAvailable(): Promise<boolean> {
        try {
            console.log('[CursorAI] Checking availability...');

            // Check if vscode.lm API is available (Cursor, VS Code 1.90+)
            if (typeof (vscode as any).lm === 'undefined') {
                console.log('[CursorAI] vscode.lm is undefined');
                return false;
            }

            if (!(vscode as any).lm.selectChatModels) {
                console.log('[CursorAI] vscode.lm.selectChatModels not available');
                return false;
            }

            // Try to get available models
            const models = await (vscode as any).lm.selectChatModels();
            console.log('[CursorAI] Found models:', models?.length || 0);

            if (models && models.length > 0) {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                console.log('[CursorAI] Model IDs:', models.map((m: any) => m.id));
            }

            return models && models.length > 0;
        } catch (error) {
            console.log('[CursorAI] Error checking availability:', error);
            return false;
        }
    }

    async generate(prompt: string): Promise<string> {
        try {
            const models = await (vscode as any).lm.selectChatModels();

            if (!models || models.length === 0) {
                throw new Error('No AI models available');
            }

            const model = models[0];
            console.log('[GuiltGuard] Using Cursor AI model:', model.id);

            const messages = [
                (vscode as any).LanguageModelChatMessage.User(prompt)
            ];

            const response = await model.sendRequest(
                messages,
                {},
                new vscode.CancellationTokenSource().token
            );

            // Collect response chunks
            let result = '';
            for await (const chunk of response.text) {
                result += chunk;
            }

            return result;
        } catch (error) {
            console.error('[GuiltGuard] Cursor AI generation failed:', error);
            throw error;
        }
    }

    getName(): string {
        return 'Cursor AI';
    }
}
