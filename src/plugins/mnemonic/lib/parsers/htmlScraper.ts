/**
 * Utility to extract questions and element names from specific HTML structures.
 */

export interface ScrapedQuestion {
    text: string;
    options: {
        text: string;
        correct: boolean;
    }[];
}

export interface ScrapedData {
    elementName: string;
    questions: ScrapedQuestion[];
}

export function parseSakaiHtml(htmlContent: string): ScrapedData {
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlContent, 'text/html');

    // 1. Extract Element Name
    let elementName = "Inconnu";
    const tds = Array.from(doc.querySelectorAll('td'));
    const elementLabelCell = tds.find(td => td.textContent?.includes('Element :'));
    if (elementLabelCell) {
        const nextCell = elementLabelCell.nextElementSibling;
        if (nextCell) {
            elementName = nextCell.textContent?.trim() || "Inconnu";
        }
    }

    // 2. Extract Questions
    const questionBlocks = doc.querySelectorAll('.question-block');
    const questions: ScrapedQuestion[] = [];

    questionBlocks.forEach((block) => {
        const questionTextNode = block.querySelector('.question');
        if (!questionTextNode) return;

        // Clean text: remove leading question numbers or icons
        const text = questionTextNode.textContent
            ?.replace(/[\n\r]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim() || "";

        if (!text || text.includes('Nombre total de questions')) return;

        const options: { text: string; correct: boolean }[] = [];
        const rows = block.querySelectorAll('.row');

        rows.forEach(row => {
            const leftCol = row.querySelector('.col-md-6:first-child');
            if (leftCol) {
                const label = leftCol.querySelector('label');
                const input = leftCol.querySelector('input');

                if (label && label.textContent?.includes(':')) {
                    const labelText = label.textContent.trim();
                    const parts = labelText.split(':');
                    const optionText = parts.slice(1).join(':').trim();

                    const isCorrect =
                        leftCol.querySelector('.checkbox-success') !== null ||
                        input?.hasAttribute('checked') ||
                        label.classList.contains('success');

                    if (optionText) {
                        options.push({ text: optionText, correct: isCorrect });
                    }
                }
            }
        });

        if (text && options.length > 0) {
            questions.push({ text, options });
        }
    });

    if (questions.length === 0) {
        throw new Error("Aucune question trouvée. Vérifiez le format HTML.");
    }

    return { elementName, questions };
}
