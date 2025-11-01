import { GoogleGenerativeAI } from '@google/generative-ai'

const apiKey = process.env.GEMINI_API_KEY

if (!apiKey) {
  throw new Error('GEMINI_API_KEY is not set')
}

const genAI = new GoogleGenerativeAI(apiKey)

export async function analyzeMenuPerformance(data: {
  items: Array<{
    name: string
    views: number
    orders: number
    revenue: number
    price: number
  }>
  period: string
}) {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' })
  
  const prompt = `
Analyze this restaurant menu performance data and provide actionable insights in JSON format.

Data for ${data.period}:
${data.items.map(item => `
- ${item.name}: ${item.views} views, ${item.orders} orders, ${item.revenue} EGP revenue, Price: ${item.price} EGP
`).join('')}

Provide insights in this JSON structure:
{
  "bestSelling": {
    "item": "item name",
    "reason": "why it's popular"
  },
  "underperforming": {
    "item": "item name",
    "reason": "why it's struggling",
    "suggestion": "what to do"
  },
  "profitability": {
    "topItem": "item name",
    "reason": "why it's profitable"
  },
  "pricingSuggestions": [
    {
      "item": "item name",
      "currentPrice": 100,
      "suggestedPrice": 110,
      "reason": "why change price"
    }
  ],
  "summary": "Overall performance summary"
}

Focus on:
1. Best selling items by both quantity and revenue
2. Underperforming items (high views but low orders)
3. Profitability analysis
4. Pricing optimization suggestions
5. General trends and patterns
`

  try {
    const result = await model.generateContent(prompt)
    const response = await result.response
    const text = response.text()
    
    // Extract JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
    
    return JSON.parse(text)
  } catch (error) {
    console.error('Gemini API error:', error)
    return {
      error: 'Failed to analyze menu performance',
      message: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

export async function generateRecommendations(context: {
  customerName?: string
  orderHistory?: Array<{ item: string; timestamp: string }>
  currentCart?: Array<{ item: string; price: number }>
  popularItems?: Array<{ item: string; orders: number }>
}) {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' })
  
  const prompt = `
As a restaurant AI assistant, provide personalized recommendations based on this context:

${context.customerName ? `Customer: ${context.customerName}\n` : ''}
${context.orderHistory ? `Order History:\n${context.orderHistory.map(h => `- ${h.item} (${h.timestamp})`).join('\n')}\n` : ''}
${context.currentCart ? `Current Cart:\n${context.currentCart.map(c => `- ${c.item} (${c.price} EGP)`).join('\n')}\n` : ''}
${context.popularItems ? `Popular Items:\n${context.popularItems.map(p => `- ${p.item} (${p.orders} orders)`).join('\n')}\n` : ''}

Provide recommendations in JSON format:
{
  "recommendations": [
    {
      "item": "item name",
      "reason": "why recommend this",
      "type": "upsell" or "personalized" or "popular"
    }
  ],
  "upsells": [
    {
      "item": "item name",
      "price": 50,
      "message": "why add this item"
    }
  ]
}

Be concise, friendly, and persuasive.
`

  try {
    const result = await model.generateContent(prompt)
    const response = await result.response
    const text = response.text()
    
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
    
    return JSON.parse(text)
  } catch (error) {
    console.error('Gemini API error:', error)
    return { recommendations: [], upsells: [] }
  }
}

export async function analyzeSentiment(feedback: Array<{
  rating: number
  comment?: string
  category?: string
}>) {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' })
  
  const prompt = `
Analyze customer feedback sentiment and provide insights:

${feedback.map((f, i) => `
${i + 1}. Rating: ${f.rating}/5${f.comment ? `\n   Comment: ${f.comment}` : ''}${f.category ? `\n   Category: ${f.category}` : ''}
`).join('\n')}

Provide JSON analysis:
{
  "overallSentiment": "positive" | "neutral" | "negative",
  "averageRating": 4.2,
  "sentimentByCategory": {
    "Food": { "sentiment": "positive", "averageRating": 4.5 },
    "Service": { "sentiment": "neutral", "averageRating": 3.8 },
    "Ambience": { "sentiment": "positive", "averageRating": 4.2 }
  },
  "topThemes": [
    { "theme": "theme name", "count": 5, "sentiment": "positive" }
  ],
  "keyInsights": [
    "insight about what customers love",
    "insight about areas needing improvement"
  ],
  "happinessIndex": 85
}
`

  try {
    const result = await model.generateContent(prompt)
    const response = await result.response
    const text = response.text()
    
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
    
    return JSON.parse(text)
  } catch (error) {
    console.error('Gemini API error:', error)
    return { error: 'Failed to analyze sentiment' }
  }
}

