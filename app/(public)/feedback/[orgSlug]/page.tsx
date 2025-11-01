import { Card, CardContent, CardHeader } from '@/components/ui/card'

export default function FeedbackWallPage({ params }: { params: { orgSlug: string } }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-red-50 dark:from-gray-950 dark:to-gray-900 py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 text-center">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
            Customer Feedback
          </h1>
          <p className="mt-4 text-lg text-gray-600 dark:text-gray-400">
            What our customers are saying
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[
            { name: 'Ahmed M.', rating: 5, comment: 'Amazing food and great service!', date: '2 days ago' },
            { name: 'Sarah H.', rating: 5, comment: 'The best burger I\'ve ever had!', date: '5 days ago' },
            { name: 'Mohamed K.', rating: 5, comment: 'Fast delivery and fresh ingredients.', date: '1 week ago' },
          ].map((feedback, index) => (
            <Card key={index} className="border-none shadow-lg bg-white dark:bg-gray-900">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <p className="font-semibold">{feedback.name}</p>
                  <div className="flex text-yellow-500">
                    {'★'.repeat(feedback.rating)}
                  </div>
                </div>
                <p className="text-sm text-gray-500">{feedback.date}</p>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 dark:text-gray-300">{feedback.comment}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-12 text-center">
          <p className="text-gray-600 dark:text-gray-400">
            Share your experience with us
          </p>
        </div>
      </div>
    </div>
  )
}

