// This file contains browser-safe utilities only. All server-side processing should be handled through API calls.

interface DocumentAnalysis {
  summary: string;
  keywords: string[];
  sentiment: 'positive' | 'negative' | 'neutral';
  extractedText: string;
}

// Simple keyword-based sentiment analysis
const positiveWords = ['good', 'great', 'excellent', 'urgent', 'important', 'resolved', 'help', 'support'];
const negativeWords = ['bad', 'poor', 'critical', 'danger', 'problem', 'issue', 'delay', 'unresolved', 'complaint'];

export function simpleSentiment(text: string): 'positive' | 'negative' | 'neutral' {
  if (typeof text !== 'string' || !text.trim()) return 'neutral';

  let score = 0;
  for (const word of text.toLowerCase().split(/\W+/)) {
    if (positiveWords.includes(word)) score++;
    if (negativeWords.includes(word)) score--;
  }
  if (score > 0) return 'positive';
  if (score < 0) return 'negative';
  return 'neutral';
}

// Simple TF-IDF-like keyword extraction
export function extractKeywords(text: string, topN = 5): string[] {
  if (typeof text !== 'string' || !text.trim() || topN <= 0) return [];

  const words = text.toLowerCase().split(/\W+/).filter(w => w.length > 3);
  const freq: Record<string, number> = {};
  words.forEach(w => { freq[w] = (freq[w] || 0) + 1; });
  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([word]) => word);
}

// Priority keywords and their weights
const priorityKeywords = {
  high: ['urgent', 'emergency', 'critical', 'immediate', 'severe', 'serious', 'dangerous', 'life-threatening'],
  medium: ['important', 'significant', 'moderate', 'concern', 'issue', 'problem'],
  low: ['minor', 'slight', 'small', 'trivial', 'non-urgent']
};

// Function to analyze text and assign priority
export async function analyzePriority(text: string): Promise<'Low' | 'Medium' | 'High'> {
  if (typeof text !== 'string' || !text.trim()) return 'Medium';

  const tokens = text.toLowerCase().split(/\W+/);

  let highScore = 0;
  let mediumScore = 0;
  let lowScore = 0;

  // Calculate scores based on keyword presence
  tokens.forEach(token => {
    if (priorityKeywords.high.includes(token)) highScore += 2;
    if (priorityKeywords.medium.includes(token)) mediumScore += 1;
    if (priorityKeywords.low.includes(token)) lowScore += 0.5;
  });

  // Calculate sentiment score
  const sentiment = simpleSentiment(text);
  if (sentiment === 'negative') highScore += 1;
  else if (sentiment === 'positive') lowScore += 0.5;

  // Determine priority based on scores
  const maxScore = Math.max(highScore, mediumScore, lowScore);
  if (maxScore === 0) return 'Medium';
  if (maxScore === highScore) return 'High';
  if (maxScore === mediumScore) return 'Medium';
  return 'Low';
}

// Function to analyze document content using the server API
export async function analyzeDocument(file: File): Promise<DocumentAnalysis> {
  try {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch('/api/analyze-document', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Failed to analyze document');
    }

    return await response.json() as DocumentAnalysis;
  } catch (caught: unknown) {
    const message = caught instanceof Error ? caught.message : 'Unknown document-analysis error';
    console.error('Error analyzing document:', message);
    throw new Error(`Failed to analyze document: ${message}`);
  }
}

// Translation is handled by the server route to avoid shipping a model in the browser bundle.
export async function translateTamilToEnglish(text: string): Promise<string> {
  if (typeof text !== 'string' || !text.trim()) return '';

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);

  try {
    const response = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, from: 'ta', to: 'en' }),
      signal: controller.signal,
    });

    const data = await response.json() as { translatedText?: string; error?: string };
    if (!response.ok) {
      throw new Error(data.error || `Translation API returned ${response.status}`);
    }

    return data.translatedText || '';
  } catch (caught: unknown) {
    const message = caught instanceof Error ? caught.message : 'Unknown translation error';
    console.error('Server-side translation failed:', message);
    return `Translation failed. Original text: ${text}`;
  } finally {
    clearTimeout(timeout);
  }
} 