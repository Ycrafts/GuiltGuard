import * as vscode from 'vscode';
import { CodeContext } from '../types';
import { ProjectAnalyzer } from './ProjectAnalyzer';

export class ContextCollector {
    private projectAnalyzer: ProjectAnalyzer;

    constructor() {
        this.projectAnalyzer = new ProjectAnalyzer();
    }

    /**
     * Collect comprehensive context: file + project + user prompts
     */
    async collect(scope: 'file' | 'project' = 'file'): Promise<CodeContext | null> {
        if (scope === 'project') {
            return this.collectProjectContext();
        } else {
            return this.collectFileContext();
        }
    }

    /**
     * Collect context for the entire project
     */
    private async collectProjectContext(): Promise<CodeContext | null> {
        const projectSummary = await this.projectAnalyzer.analyze();

        if (!projectSummary) {
            return null;
        }

        const projectContext = this.projectAnalyzer.formatForPrompt(projectSummary);

        return {
            fileName: projectSummary.name,
            language: 'project',
            symbols: projectSummary.architecture,
            imports: projectSummary.dependencies.slice(0, 5),
            projectType: projectSummary.type,
            framework: projectSummary.framework,
            dependencies: projectSummary.dependencies,
            projectContext,
            recentPrompts: []
        };
    }

    /**
     * Collect context for the current file
     */
    private async collectFileContext(): Promise<CodeContext | null> {
        const fileContext = await this.collectFileContextOnly();
        if (!fileContext || !fileContext.fileName || !fileContext.language) {
            return null;
        }

        const projectContext = await this.collectBasicProjectContext();
        const userPrompts = await this.collectUserPrompts();

        return {
            fileName: fileContext.fileName,
            language: fileContext.language,
            symbols: fileContext.symbols || [],
            imports: fileContext.imports || [],
            ...projectContext,
            recentPrompts: userPrompts
        };
    }

    /**
     * Collect context from the active file
     */
    private async collectFileContextOnly(): Promise<Partial<CodeContext> | null> {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            return null;
        }

        const document = editor.document;
        const symbols = await this.getSymbols(document);
        const imports = this.extractImports(document.getText(), document.languageId);

        return {
            fileName: document.fileName.split(/[\\/]/).pop() || 'unknown',
            language: document.languageId,
            symbols,
            imports
        };
    }

    /**
     * Collect basic project-level context
     */
    private async collectBasicProjectContext(): Promise<Partial<CodeContext>> {
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder) {
            return {};
        }

        try {
            // Read package.json to understand project
            const packageJsonUri = vscode.Uri.joinPath(workspaceFolder.uri, 'package.json');
            const packageJsonDoc = await vscode.workspace.openTextDocument(packageJsonUri);
            const packageJson = JSON.parse(packageJsonDoc.getText());

            // Detect framework/library
            const deps = { ...packageJson.dependencies, ...packageJson.devDependencies };
            const framework = this.detectFramework(deps);
            const projectType = this.detectProjectType(deps);

            return {
                projectType,
                framework,
                dependencies: Object.keys(deps).slice(0, 10) // Top 10 deps
            };
        } catch {
            return {};
        }
    }

    /**
     * Collect recent user prompts from Cursor chat
     */
    private async collectUserPrompts(): Promise<string[]> {
        // TODO: Implement Cursor chat history reading
        // This requires accessing Cursor's chat panel/history
        // For now, return empty array

        // Potential approaches:
        // 1. Read from Cursor's chat output channel
        // 2. Access chat history via Cursor-specific API (if available)
        // 3. Parse workspace state/storage

        return [];
    }

    private async getSymbols(document: vscode.TextDocument): Promise<string[]> {
        try {
            const symbols = await vscode.commands.executeCommand<vscode.DocumentSymbol[]>(
                'vscode.executeDocumentSymbolProvider',
                document.uri
            );

            if (!symbols) {
                return [];
            }

            return symbols.map(s => s.name).slice(0, 10); // Top 10 symbols
        } catch {
            return [];
        }
    }

    private extractImports(text: string, language: string): string[] {
        const imports: string[] = [];
        const lines = text.split('\n').slice(0, 50); // Only check first 50 lines

        for (const line of lines) {
            const trimmed = line.trim();

            if (language === 'typescript' || language === 'javascript') {
                if (trimmed.startsWith('import ') || trimmed.startsWith('require(')) {
                    imports.push(trimmed);
                }
            } else if (language === 'python') {
                if (trimmed.startsWith('import ') || trimmed.startsWith('from ')) {
                    imports.push(trimmed);
                }
            }

            if (imports.length >= 5) break; // Max 5 imports
        }

        return imports;
    }

    private detectFramework(deps: Record<string, string>): string | undefined {
        if (deps.react) return 'React';
        if (deps.vue) return 'Vue';
        if (deps['@angular/core']) return 'Angular';
        if (deps.svelte) return 'Svelte';
        if (deps.next) return 'Next.js';
        if (deps.express) return 'Express';
        if (deps.fastify) return 'Fastify';
        return undefined;
    }

    private detectProjectType(deps: Record<string, string>): string {
        if (deps.react || deps.vue || deps['@angular/core']) return 'Frontend';
        if (deps.express || deps.fastify) return 'Backend';
        if (deps.next) return 'Full-stack';
        if (deps.typescript) return 'TypeScript';
        return 'JavaScript';
    }
}
