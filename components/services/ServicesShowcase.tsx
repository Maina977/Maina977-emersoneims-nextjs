'use client';

import { Suspense, lazy } from 'react';
import ScrollReveal from '@/components/gsap/ScrollReveal';

const NikeStyleServiceCard = lazy(() => import('./NikeStyleServiceCard'));

const services = [
  {
    title: 'Generator Systems',
    description: 'Premium diesel generators engineered for reliability, efficiency, and performance. New VOLTKA sets on Cummins engines from 10 kVA to 3000 kVA, used sets of other makes, and servicing for all major makes.',
    image: '/images/GEN%202-1920x1080.png',
    href: '/generators',
    stats: [
      { label: 'New range', value: '10–3000 kVA' },
      { label: 'Warranty', value: '2 years' },
    ],
    tags: ['Diesel', 'New & Used', 'Service'],
  },
  {
    title: 'Solar Energy',
    description: 'Transform sunlight into sustainable power. Our solar solutions range from homes to commercial and industrial sites, with the saving modelled for your site before you commit.',
    image: '/images/solar%20power%20farms.png',
    href: '/solar',
    stats: [
      { label: 'Design', value: 'Per site' },
      { label: 'Savings', value: 'Modelled' },
    ],
    tags: ['Residential', 'Commercial', 'Grid-Tie'],
  },
  {
    title: 'Intelligent Diagnostics',
    description: 'Fault-finding guides, fault-code lookups and calculators for generators, solar, UPS and motors, with an engineer to confirm every diagnosis.',
    image: '/images/solar%20changeover%20control.png',
    href: '/diagnostics',
    stats: [
      { label: 'Tools', value: 'Free' },
      { label: 'Engineer', value: 'On call' },
    ],
    tags: ['Fault codes', 'Calculators', 'Guides'],
  },
];

export default function ServicesShowcase() {
  return (
    <section className="section-spacing-xl bg-black">
      <div className="container-wide container-spacing">
        <ScrollReveal direction="up" delay={0}>
          <div className="text-center mb-16">
            <h2 className="text-display-1 font-display text-white mb-4">
              Our Solutions
            </h2>
            <p className="text-body-large text-text-secondary max-w-2xl mx-auto">
              Premium energy infrastructure solutions engineered for excellence,
              designed for the future.
            </p>
          </div>
        </ScrollReveal>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {services.map((service, index) => (
            <ScrollReveal
              key={service.href}
              direction="up"
              delay={index * 0.1}
            >
              <Suspense fallback={
                <div className="h-96 bg-gray-900 rounded-2xl animate-pulse" />
              }>
                <NikeStyleServiceCard
                  {...service}
                  index={index}
                />
              </Suspense>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

