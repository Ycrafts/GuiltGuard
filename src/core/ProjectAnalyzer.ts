import * as vscode from 'vscode';
import * as path from 'path';

export interface ProjectSummary {
    name: string;
    type: string;
    framework?: string;
    architecture: string[];
    keyFiles: string[];
    dependencies: string[];
    fileStructure: string;
    readme?: string;
}

export class ProjectAnalyzer {
    /**
     * Analyze the entire project and create a compact summary
     * This uses only VS Code APIs - no external API calls
     */
    async analyze(): Promise<ProjectSummary | null> {
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder) {
            return null;
        }

        const summary: ProjectSummary = {
            name: workspaceFolder.name,
            type: 'unknown',
            architecture: [],
            keyFiles: [],
            dependencies: [],
            fileStructure: ''
        };

        // Analyze package.json
        await this.analyzePackageJson(workspaceFolder, summary);

        // Analyze file structure
        await this.analyzeFileStructure(workspaceFolder, summary);

        // Read README
        await this.analyzeReadme(workspaceFolder, summary);

        // Detect architecture patterns
        this.detectArchitecture(summary);

        return summary;
    }

    private async analyzePackageJson(
        workspaceFolder: vscode.WorkspaceFolder,
        summary: ProjectSummary
    ): Promise<void> {
        try {
            const packageJsonUri = vscode.Uri.joinPath(workspaceFolder.uri, 'package.json');
            const doc = await vscode.workspace.openTextDocument(packageJsonUri);
            const packageJson = JSON.parse(doc.getText());

            // Get dependencies
            const deps = { ...packageJson.dependencies, ...packageJson.devDependencies };
            summary.dependencies = Object.keys(deps).slice(0, 15); // Top 15

            // Detect framework
            if (deps.react) summary.framework = 'React';
            else if (deps.vue) summary.framework = 'Vue';
            else if (deps['@angular/core']) summary.framework = 'Angular';
            else if (deps.svelte) summary.framework = 'Svelte';
            else if (deps.next) summary.framework = 'Next.js';
            else if (deps.express) summary.framework = 'Express';
            else if (deps.fastify) summary.framework = 'Fastify';

            // Detect project type
            if (deps.react || deps.vue || deps['@angular/core']) {
                summary.type = 'Frontend';
            } else if (deps.express || deps.fastify) {
                summary.type = 'Backend';
            } else if (deps.next) {
                summary.type = 'Full-stack';
            } else if (deps.typescript) {
                summary.type = 'TypeScript';
            } else {
                summary.type = 'JavaScript';
            }
        } catch {
            // No package.json or error reading it
        }
    }

    private async analyzeFileStructure(
        workspaceFolder: vscode.WorkspaceFolder,
        summary: ProjectSummary
    ): Promise<void> {
        try {
            // Find key files (limit to avoid too much data)
            const files = await vscode.workspace.findFiles(
                '**/*.{ts,tsx,js,jsx,py,java,go,rs}',
                '**/node_modules/**',
                50 // Limit to 50 files
            );

            // Group by directory
            const dirMap = new Map<string, number>();
            const keyFiles: string[] = [];

            for (const file of files) {
                const relativePath = vscode.workspace.asRelativePath(file);
                const dir = path.dirname(relativePath);

                // Count files per directory
                dirMap.set(dir, (dirMap.get(dir) || 0) + 1);

                // Identify key files
                const fileName = path.basename(relativePath);
                if (
                    fileName.includes('index') ||
                    fileName.includes('main') ||
                    fileName.includes('app') ||
                    fileName.includes('server') ||
                    fileName.includes('config') ||
                    fileName.includes('route') ||
                    fileName.includes('controller')
                ) {
                    keyFiles.push(relativePath);
                }
            }

            summary.keyFiles = keyFiles.slice(0, 10); // Top 10 key files

            // Create compact file structure representation
            const topDirs = Array.from(dirMap.entries())
                .sort((a, b) => b[1] - a[1])
                .slice(0, 8)
                .map(([dir, count]) => `${dir}/ (${count} files)`);

            summary.fileStructure = topDirs.join(', ');
        } catch (error) {
            console.error('[ProjectAnalyzer] Error analyzing file structure:', error);
        }
    }

    private async analyzeReadme(
        workspaceFolder: vscode.WorkspaceFolder,
        summary: ProjectSummary
    ): Promise<void> {
        try {
            const readmeUri = vscode.Uri.joinPath(workspaceFolder.uri, 'README.md');
            const doc = await vscode.workspace.openTextDocument(readmeUri);
            const text = doc.getText();

            // Extract first 500 characters (summary section usually)
            summary.readme = text.substring(0, 500).trim();
        } catch {
            // No README or error reading it
        }
    }

    private detectArchitecture(summary: ProjectSummary): void {
        const patterns: string[] = [];

        // Detect from file structure
        if (summary.fileStructure.includes('components')) patterns.push('Component-based');
        if (summary.fileStructure.includes('controllers')) patterns.push('MVC');
        if (summary.fileStructure.includes('services')) patterns.push('Service Layer');
        if (summary.fileStructure.includes('models')) patterns.push('Data Models');
        if (summary.fileStructure.includes('routes') || summary.fileStructure.includes('api')) {
            patterns.push('REST API');
        }
        if (summary.fileStructure.includes('store') || summary.fileStructure.includes('redux')) {
            patterns.push('State Management');
        }

        // Detect from dependencies
        if (summary.dependencies.includes('redux')) patterns.push('Redux');
        if (summary.dependencies.includes('graphql')) patterns.push('GraphQL');
        if (summary.dependencies.includes('prisma')) patterns.push('Prisma ORM');
        if (summary.dependencies.includes('mongoose')) patterns.push('MongoDB');

        summary.architecture = patterns;
    }

    /**
     * Create a compact text summary for AI prompt (minimal tokens)
     */
    formatForPrompt(summary: ProjectSummary): string {
        let prompt = `Project: ${summary.name}\n`;
        prompt += `Type: ${summary.type}\n`;

        if (summary.framework) {
            prompt += `Framework: ${summary.framework}\n`;
        }

        if (summary.architecture.length > 0) {
            prompt += `Architecture: ${summary.architecture.join(', ')}\n`;
        }

        if (summary.dependencies.length > 0) {
            prompt += `Key Dependencies: ${summary.dependencies.slice(0, 8).join(', ')}\n`;
        }

        if (summary.fileStructure) {
            prompt += `Structure: ${summary.fileStructure}\n`;
        }

        if (summary.keyFiles.length > 0) {
            prompt += `Key Files: ${summary.keyFiles.slice(0, 5).join(', ')}\n`;
        }

        if (summary.readme) {
            prompt += `\nAbout: ${summary.readme.substring(0, 200)}...\n`;
        }

        return prompt;
    }
}
