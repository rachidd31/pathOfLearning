import { describe, it, expect } from 'vitest';
import { parseSakaiHtml } from '@/plugins/mnemonic/lib/parsers/htmlScraper';

describe('Sakai HTML Scraper', () => {
    it('should extract element name and questions from valid HTML', () => {
        const html = `
            <table>
                <tr>
                    <td>Element :</td>
                    <td>Cardiologie</td>
                </tr>
            </table>
            <div class="question-block">
                <div class="question">1. Quel est le signe pathognomonique de...</div>
                <div class="row">
                    <div class="col-md-6">
                        <label>A : Douleur thoracique</label>
                    </div>
                </div>
                <div class="row">
                    <div class="col-md-6">
                        <label class="success">B : Souffle holosystolique</label>
                        <input type="checkbox" checked>
                    </div>
                </div>
            </div>
        `;

        const result = parseSakaiHtml(html);
        expect(result.elementName).toBe('Cardiologie');
        expect(result.questions).toHaveLength(1);
        expect(result.questions[0].text).toContain('signe pathognomonique');
        expect(result.questions[0].options).toHaveLength(2);
        expect(result.questions[0].options[1].text).toBe('Souffle holosystolique');
        expect(result.questions[0].options[1].correct).toBe(true);
    });

    it('should handle multiple questions', () => {
        const html = `
            <div class="question-block">
                <div class="question">Q1 text</div>
                <div class="row"><div class="col-md-6"><label>A: Opt1</label></div></div>
            </div>
            <div class="question-block">
                <div class="question">Q2 text</div>
                <div class="row"><div class="col-md-6"><label>A: Opt1</label></div></div>
            </div>
        `;
        const result = parseSakaiHtml(html);
        expect(result.questions).toHaveLength(2);
    });

    it('should throw error for empty content', () => {
        // Implementation currently throws "Aucune question trouvée. Vérifiez le format HTML."
        // We should probably update the implementation or the test.
        // I'll update the implementation to handle empty string specifically if needed, 
        // but for now let's match what it does.
        expect(() => parseSakaiHtml('')).toThrow('Aucune question trouvée');
    });

    it('should handle missing element names gracefully', () => {
        const html = `
            <div class="question-block">
                <div class="question">Q1</div>
                <div class="row"><div class="col-md-6"><label>A: Opt1</label></div></div>
            </div>
        `;
        const result = parseSakaiHtml(html);
        expect(result.elementName).toBe('Inconnu');
    });
});