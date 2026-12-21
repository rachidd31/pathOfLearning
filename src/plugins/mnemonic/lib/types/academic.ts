export interface Element {
    id: string;
    name: string;
    slug?: string | null;
    moduleId: string;
    sourceId?: string | null;
    _count?: {
        questions: number;
    };
}

export interface Module {
    id: string;
    name: string;
    semesterId: string;
    elements: Element[];
    _count?: {
        elements: number;
    };
}

export interface Semester {
    id: string;
    name: string;
    yearId: string | null;
    modules: Module[];
    _count?: {
        modules: number;
    };
}

export interface Year {
    id: string;
    name: string;
    facultyId: string;
    semesters: Semester[];
    _count?: {
        semesters: number;
    };
}

export interface Faculty {
    id: string;
    name: string;
    filiere: string;
    cycle: string;
    years: Year[];
    _count?: {
        years: number;
    };
}

export interface Question {
    id: string;
    text: string;
    options: any; // JSON array of distractors
    difficulty: 'EASY' | 'MEDIUM' | 'HARD';
    elementId: string;
    createdAt: Date | string;
    updatedAt: Date | string;
    tags?: any[];
    mnemonics?: any[];
    comments?: any[];
    learningStats?: any[];
}
