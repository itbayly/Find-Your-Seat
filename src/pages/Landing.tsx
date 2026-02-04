import { Link } from 'react-router-dom'
import { Button } from '@/components/shared'
import {
  MapPin,
  Users,
  QrCode,
  Smartphone,
  ArrowRight,
  Check,
} from 'lucide-react'

const features = [
  {
    icon: Users,
    title: 'Easy Guest Management',
    description:
      'Import your guest list from a spreadsheet or add guests manually. Group families and friends together.',
  },
  {
    icon: MapPin,
    title: 'Visual Seating Designer',
    description:
      'Drag and drop tables, landmarks, and assign seats with an intuitive visual editor.',
  },
  {
    icon: QrCode,
    title: 'QR Code Access',
    description:
      'Generate a QR code for your event. Guests scan and instantly find their seats.',
  },
  {
    icon: Smartphone,
    title: 'Mobile-Friendly Guest View',
    description:
      'Guests can search for their names and see an animated zoom to their assigned seat.',
  },
]

const benefits = [
  'No more paper seating charts',
  'Reduce guest confusion',
  'Easy last-minute changes',
  'Professional presentation',
  'Works on any device',
]

export default function Landing() {
  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <MapPin className="w-6 h-6 text-primary-600" />
              <span className="text-xl font-bold text-gray-900">
                Find Your Seat
              </span>
            </div>
            <div className="flex items-center gap-4">
              <Link
                to="/login"
                className="text-gray-600 hover:text-gray-900 font-medium"
              >
                Sign In
              </Link>
              <Link to="/signup">
                <Button>Get Started</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="py-20 bg-gradient-to-b from-primary-50 to-white">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h1 className="text-5xl font-bold text-gray-900 mb-6">
            Effortless Event Seating
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Create beautiful seating charts for weddings, galas, and events.
            Let guests find their seats with a simple QR code scan.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link to="/signup">
              <Button size="lg" icon={<ArrowRight className="w-5 h-5" />}>
                Create Your First Event
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="secondary" size="lg">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            Everything You Need
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature) => (
              <div key={feature.title} className="text-center">
                <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <feature.icon className="w-6 h-6 text-primary-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">
            Why Use Find Your Seat?
          </h2>
          <div className="grid sm:grid-cols-2 gap-4 max-w-xl mx-auto">
            {benefits.map((benefit) => (
              <div
                key={benefit}
                className="flex items-center gap-3 text-left p-3"
              >
                <Check className="w-5 h-5 text-accent-600 flex-shrink-0" />
                <span className="text-gray-700">{benefit}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Ready to Get Started?
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            Create your first seating chart in minutes.
          </p>
          <Link to="/signup">
            <Button size="lg">Create Free Account</Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-gray-200">
        <div className="max-w-7xl mx-auto px-4 text-center text-gray-600">
          <p>&copy; {new Date().getFullYear()} Find Your Seat. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
