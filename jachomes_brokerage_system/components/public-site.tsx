'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import Image from 'next/image';
import Swal from 'sweetalert2';
import { apiErrorMessage } from '@/api_func_js/common';
import { createPublicInquiry } from '@/api_func_js/inquiry';
import { getPublicProperties } from '@/api_func_js/properties';

type Property = {
  id: number | string;
  code: string;
  name: string;
  type: string;
  city: string;
  province: string;
  price: number;
  beds: number;
  baths: number;
  area: number;
  lot: number;
  description: string;
  photo: string;
};

const propertyPhotos = [
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1200&q=85',
  'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1200&q=85',
];

const sampleProperties: Property[] = [
  {
    id: 'JAC-PR-001',
    code: 'JAC-PR-001',
    name: 'Modern Family Home in Uptown',
    type: 'House and Lot',
    city: 'Cagayan de Oro',
    province: 'Misamis Oriental',
    price: 6850000,
    beds: 4,
    baths: 3,
    area: 145,
    lot: 180,
    description:
      'A welcoming family home with a practical layout and nearby lifestyle conveniences.',
    photo: propertyPhotos[0],
  },
  {
    id: 'JAC-PR-002',
    code: 'JAC-PR-002',
    name: 'Cityview Condominium Residence',
    type: 'Condominium',
    city: 'Cagayan de Oro',
    province: 'Misamis Oriental',
    price: 3250000,
    beds: 2,
    baths: 1,
    area: 58,
    lot: 0,
    description: 'A compact city residence for buyers who prefer an urban location.',
    photo: propertyPhotos[1],
  },
  {
    id: 'JAC-PR-003',
    code: 'JAC-PR-003',
    name: 'Garden Townhouse',
    type: 'Townhouse',
    city: 'Iligan City',
    province: 'Lanao del Norte',
    price: 4200000,
    beds: 3,
    baths: 2,
    area: 92,
    lot: 105,
    description: 'A townhouse with a private outdoor area and dedicated parking.',
    photo: propertyPhotos[2],
  },
  {
    id: 'JAC-PR-004',
    code: 'JAC-PR-004',
    name: 'Residential Lot Opportunity',
    type: 'Residential Lot',
    city: 'Opol',
    province: 'Misamis Oriental',
    price: 2400000,
    beds: 0,
    baths: 0,
    area: 0,
    lot: 250,
    description: 'A residential lot for buyers planning a custom home build.',
    photo: propertyPhotos[3],
  },
  {
    id: 'JAC-PR-005',
    code: 'JAC-PR-005',
    name: 'Two-Storey Starter Home',
    type: 'House and Lot',
    city: 'El Salvador City',
    province: 'Misamis Oriental',
    price: 3850000,
    beds: 3,
    baths: 2,
    area: 88,
    lot: 100,
    description: 'An entry-level family home with a functional two-storey layout.',
    photo: propertyPhotos[4],
  },
  {
    id: 'JAC-PR-006',
    code: 'JAC-PR-006',
    name: 'Premium Hillside Residence',
    type: 'House and Lot',
    city: 'Cagayan de Oro',
    province: 'Misamis Oriental',
    price: 11800000,
    beds: 5,
    baths: 4,
    area: 230,
    lot: 300,
    description: 'A larger residence with generous indoor and outdoor space.',
    photo: propertyPhotos[5],
  },
];

const heroSlides = [
  propertyPhotos[0],
  propertyPhotos[2],
  propertyPhotos[5],
];

const money = (amount: number) =>
  new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    maximumFractionDigits: 0,
  }).format(amount);

const fromDatabase = (rows: Record<string, unknown>[]): Property[] =>
  rows.map((row, index) => ({
    id: Number(row.property_id),
    code: String(row.property_code || `JAC-PR-${String(index + 1).padStart(3, '0')}`),
    name: String(row.property_name || row.property_title || 'Property listing'),
    type: String(row.property_type || 'Property'),
    city: String(row.city || ''),
    province: String(row.province || ''),
    price: Number(row.list_price || 0),
    beds: Number(row.bedrooms || 0),
    baths: Number(row.bathrooms || 0),
    area: Number(row.floor_area || 0),
    lot: Number(row.lot_area || 0),
    description: String(row.description || 'Contact our team for more information.'),
    photo: propertyPhotos[index % propertyPhotos.length],
  }));

export default function PublicSite() {
  const [properties, setProperties] = useState(sampleProperties);
  const [hasDatabaseListings, setHasDatabaseListings] = useState(false);
  const [heroIndex, setHeroIndex] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedType, setSelectedType] = useState('');
  const [location, setLocation] = useState('');
  const [budget, setBudget] = useState('');
  const [beds, setBeds] = useState('');
  const [interest, setInterest] = useState('');
  const [inquiryKind, setInquiryKind] = useState<'buyer' | 'seller'>('buyer');
  const [propertyOwnerType, setPropertyOwnerType] = useState<'developer' | 'individual'>('individual');
  const [sellerProperties, setSellerProperties] = useState([
    { key: 1, name: '', type: '', location: '', askingPrice: '' },
  ]);
  const [nextSellerPropertyKey, setNextSellerPropertyKey] = useState(2);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [inquiryProperty, setInquiryProperty] = useState<Property | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    getPublicProperties()
      .then((rows: Record<string, unknown>[]) => {
        if (active && rows.length) {
          setProperties(fromDatabase(rows));
          setHasDatabaseListings(true);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroIndex((current) => (current + 1) % heroSlides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  const filteredProperties = useMemo(() => {
    const query = location.trim().toLowerCase();
    const minimumBeds = Number(beds || 0);
    const maximumBudget = Number(budget || 0);
    return properties.filter((property) => {
      const matchesLocation =
        !query ||
        `${property.name} ${property.city} ${property.province}`
          .toLowerCase()
          .includes(query);
      const matchesType = !selectedType || property.type === selectedType;
      const matchesBudget = !maximumBudget || property.price <= maximumBudget;
      const matchesBeds = property.beds >= minimumBeds;
      return matchesLocation && matchesType && matchesBudget && matchesBeds;
    });
  }, [beds, budget, location, properties, selectedType]);

  const applySearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    document.getElementById('properties')?.scrollIntoView({ behavior: 'smooth' });
  };

  const startInquiry = (property?: Property) => {
    setInquiryKind('buyer');
    setSelectedProperty(null);
    setInquiryProperty(property || null);
    setInterest(property?.type || '');
    if (property) setSelectedType(property.type);
    window.setTimeout(() => {
      document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
      const message = document.querySelector<HTMLTextAreaElement>('[name="message"]');
      if (message && property) {
        message.value = `I am interested in ${property.name} (${property.code}). Please share more details.`;
      }
    }, 0);
  };

  const submitInquiry = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setSubmitting(true);
    try {
      await createPublicInquiry({
        name: values.get('name'),
        email: values.get('email'),
        phone: values.get('phone'),
        facebookName: values.get('facebookName'),
        inquiryKind,
        interest: values.get('interest'),
        location: values.get('location'),
        budget: values.get('budget'),
        propertyOwnerType: values.get('propertyOwnerType'),
        propertyOwnerName: values.get('propertyOwnerName'),
        sellerProperties: sellerProperties.map(({ name, type, location, askingPrice }) => ({ name, type, location, askingPrice })),
        message: values.get('message'),
        propertyId: inquiryProperty && typeof inquiryProperty.id === 'number'
          ? inquiryProperty.id
          : '',
      });
      form.reset();
      setInquiryProperty(null);
      setInterest('');
      setInquiryKind('buyer');
      setSellerProperties([{ key: 1, name: '', type: '', location: '', askingPrice: '' }]);
      setNextSellerPropertyKey(2);
      await Swal.fire({
        icon: 'success',
        title: 'Inquiry submitted for review',
        text: 'Thank you. The JAC Homes broker will review your lead and assign the next step.',
        confirmButtonColor: '#557d1b',
      });
    } catch (error) {
      await Swal.fire({
        icon: 'error',
        title: 'We could not send your inquiry',
        text: apiErrorMessage(
          error,
          'Check that the PHP API and PostgreSQL database are running, then try again.',
        ),
        confirmButtonColor: '#557d1b',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="public-site">
      <div className="public-topline">
        <div className="public-wrap topline-inner">
          <span>JAC HOMES REALTY · MAKING YOUR DREAM PROPERTY A REALITY</span>
          <span>Serving Cagayan de Oro and nearby communities</span>
        </div>
      </div>

      <header className="public-header">
        <div className="public-wrap public-head">
          <a className="public-brand" href="#home" aria-label="JAC Homes Realty home">
            <Image src="/assets/logo.jpg" alt="JAC Homes Realty" width={447} height={447} priority />
          </a>
          <button
            className="public-menu-toggle"
            type="button"
            aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? '×' : '☰'}
          </button>
          <nav className={`public-nav${menuOpen ? ' is-open' : ''}`} aria-label="Main navigation">
            <a href="#home" onClick={() => setMenuOpen(false)}>Home</a>
            <a href="#properties" onClick={() => setMenuOpen(false)}>Properties</a>
            <a href="#about" onClick={() => setMenuOpen(false)}>Our Story</a>
            <a href="#journey" onClick={() => setMenuOpen(false)}>Buying Guide</a>
            <a href="#contact" onClick={() => setMenuOpen(false)}>Contact</a>
          </nav>
          <div className="public-head-actions">
            <a className="public-login-link" href="/login">Staff sign in</a>
            <a className="public-button public-button-small" href="#contact">Make an inquiry</a>
          </div>
        </div>
      </header>

      <section className="public-hero" id="home">
        <div className="hero-slides" aria-hidden="true">
          {heroSlides.map((photo, index) => (
            <div
              className={`hero-slide${heroIndex === index ? ' active' : ''}`}
              key={photo}
              style={{ backgroundImage: `url("${photo}")` }}
            />
          ))}
        </div>
        <div className="hero-shade" />
        <div className="public-wrap hero-inner">
          <div className="hero-content">
            <span className="hero-kicker">A home for every new beginning</span>
            <h1>Find the place where life feels right.</h1>
            <p>
              Explore homes, lots and property projects with JAC Homes Realty.
              Discover your options and speak directly with a property specialist.
            </p>
            <div className="hero-actions">
              <a className="public-button" href="#properties">Explore properties <span>→</span></a>
              <a className="public-button public-button-glass" href="#contact">Make an inquiry</a>
            </div>
            <span className="hero-caption">Personal guidance from your first question onward.</span>
          </div>
        </div>
        <div className="hero-controls" aria-label="Featured property images">
          <button
            className="hero-arrow"
            type="button"
            aria-label="Previous image"
            onClick={() => setHeroIndex((current) => (current + heroSlides.length - 1) % heroSlides.length)}
          >
            ‹
          </button>
          <div className="hero-dots">
            {heroSlides.map((slide, index) => (
              <button
                className={`hero-dot${heroIndex === index ? ' active' : ''}`}
                type="button"
                aria-label={`Show featured image ${index + 1}`}
                key={slide}
                onClick={() => setHeroIndex(index)}
              />
            ))}
          </div>
          <button
            className="hero-arrow"
            type="button"
            aria-label="Next image"
            onClick={() => setHeroIndex((current) => (current + 1) % heroSlides.length)}
          >
            ›
          </button>
        </div>
      </section>

      <section className="public-section listings-section" id="properties">
        <div className="public-wrap">
          <div className="section-heading">
            <div>
              <span className="public-eyebrow">Explore the listings</span>
              <h2>Find a property to call yours.</h2>
              <p>Browse property opportunities and ask our team to confirm current details.</p>
            </div>
            <span className="listing-count">{filteredProperties.length} LISTINGS</span>
          </div>

          <form className="property-search" onSubmit={applySearch}>
            <label className="search-location">
              <span>LOCATION</span>
              <input
                className="form-control"
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                placeholder="City, neighborhood or project"
              />
            </label>
            <label>
              <span>PROPERTY TYPE</span>
              <select
                className="form-select"
                value={selectedType}
                onChange={(event) => setSelectedType(event.target.value)}
              >
                <option value="">All property types</option>
                <option>House and Lot</option>
                <option>Condominium</option>
                <option>Townhouse</option>
                <option>Residential Lot</option>
              </select>
            </label>
            <label>
              <span>MAXIMUM BUDGET</span>
              <select className="form-select" value={budget} onChange={(event) => setBudget(event.target.value)}>
                <option value="">Any budget</option>
                <option value="3000000">Below ₱3,000,000</option>
                <option value="5000000">Up to ₱5,000,000</option>
                <option value="8000000">Up to ₱8,000,000</option>
              </select>
            </label>
            <label>
              <span>BEDROOMS</span>
              <select className="form-select" value={beds} onChange={(event) => setBeds(event.target.value)}>
                <option value="">Any</option>
                <option value="2">2+ bedrooms</option>
                <option value="3">3+ bedrooms</option>
                <option value="4">4+ bedrooms</option>
              </select>
            </label>
            <button className="public-button search-submit" type="submit">Search properties</button>
          </form>

          <div className="property-filters" aria-label="Property category filters">
            {['', 'House and Lot', 'Condominium', 'Townhouse', 'Residential Lot'].map((type) => (
              <button
                className={`filter-chip${selectedType === type ? ' active' : ''}`}
                type="button"
                key={type || 'all'}
                onClick={() => setSelectedType(type)}
              >
                {type || 'All properties'}
              </button>
            ))}
          </div>

          <div className="property-grid">
            {filteredProperties.map((property) => (
              <article className="listing-card" key={property.id}>
                <button
                  className="listing-visual"
                  type="button"
                  style={{ backgroundImage: `url("${property.photo}")` }}
                  onClick={() => setSelectedProperty(property)}
                  aria-label={`View ${property.name}`}
                >
                  <span className="listing-type">{property.type}</span>
                  <span className="listing-code">{property.code}</span>
                </button>
                <div className="listing-body">
                  <span className="listing-location">{property.city.toUpperCase()}{property.province ? ` · ${property.province.toUpperCase()}` : ''}</span>
                  <h3>{property.name}</h3>
                  <div className="listing-price">{money(property.price)}</div>
                  <div className="listing-meta">
                    {property.beds > 0 && <span>{property.beds} beds</span>}
                    {property.baths > 0 && <span>{property.baths} baths</span>}
                    <span>{property.area || property.lot} sqm{property.area && property.lot ? ' floor' : ''}</span>
                  </div>
                  <div className="listing-card-foot">
                    <span className="listing-reference">Ref: {property.code}</span>
                    <button className="text-link" type="button" onClick={() => setSelectedProperty(property)}>
                      View details <span>→</span>
                    </button>
                  </div>
                  <div className="listing-action-row">
                    <button className="listing-inquire" type="button" onClick={() => startInquiry(property)}>
                      Ask about this property
                    </button>
                  </div>
                </div>
              </article>
            ))}
            {filteredProperties.length === 0 && (
              <div className="listing-empty">
                <span className="empty-mark">⌂</span>
                <h3>No properties match those filters.</h3>
                <p>Try another search or send an inquiry and our team can help you explore.</p>
                <button className="public-button" type="button" onClick={() => {
                  setLocation(''); setBudget(''); setBeds(''); setSelectedType('');
                }}>Clear filters</button>
              </div>
            )}
          </div>
          <p className="listing-disclaimer">
            {hasDatabaseListings
              ? 'Listing information is subject to confirmation by a JAC Homes Realty representative.'
              : 'Preview listings are illustrative. Connect the PostgreSQL API to show approved live properties.'}
          </p>
        </div>
      </section>

      <section className="opportunities-section">
        <div className="public-wrap">
          <div className="section-heading section-heading-light">
            <div>
              <span className="public-eyebrow">Property opportunities</span>
              <h2>Explore places and projects.</h2>
            </div>
            <a href="#contact" className="section-text-link">Ask us what’s available <span>→</span></a>
          </div>
          <div className="opportunity-grid">
            <article className="opportunity-card">
              <span className="opportunity-number">01</span>
              <div className="opportunity-icon">⌂</div>
              <h3>House and Lot Communities</h3>
              <p>Explore family homes, starter homes and residential communities in selected locations.</p>
            </article>
            <article className="opportunity-card">
              <span className="opportunity-number">02</span>
              <div className="opportunity-icon">▥</div>
              <h3>Condominium Living</h3>
              <p>Ask about units, floor areas, building amenities and project details.</p>
            </article>
            <article className="opportunity-card">
              <span className="opportunity-number">03</span>
              <div className="opportunity-icon">⌖</div>
              <h3>Residential Lots</h3>
              <p>Find land options for a future home or a long-term property plan.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="public-section about-section" id="about">
        <div className="public-wrap about-layout">
          <div className="about-intro">
            <span className="public-eyebrow">Who we are</span>
            <h2>Guided by purpose. Focused on people.</h2>
            <p>We help make each property journey clearer through responsive service and personal guidance.</p>
            <a className="about-link" href="#contact">Talk with our team <span>→</span></a>
          </div>
          <div className="mission-card">
            <div className="mission-symbol">“</div>
            <span className="mission-label">OUR MISSION</span>
            <h3>Making property journeys clearer and more accessible.</h3>
            <p>To guide individuals and families through their property search with clear information and dependable real estate service.</p>
          </div>
          <div className="vision-card">
            <span className="mission-label">OUR VISION</span>
            <h3>To be a trusted name in real estate service.</h3>
            <p>To become a respected real estate partner known for professionalism, integrity and meaningful client relationships.</p>
          </div>
          <p className="draft-note">Draft mission and vision copy for review by JAC Homes Realty.</p>
        </div>
      </section>

      <section className="journey-section" id="journey">
        <div className="public-wrap">
          <div className="section-heading">
            <div>
              <span className="public-eyebrow">Your buying journey</span>
              <h2>Simple steps. Personal guidance.</h2>
              <p>Start as a guest. Our team can help you move from a first question to next steps.</p>
            </div>
          </div>
          <div className="journey-steps">
            <article className="journey-step">
              <span className="journey-number">01</span>
              <div><h3>Explore</h3><p>Browse property listings and identify homes or projects that interest you.</p></div>
            </article>
            <article className="journey-step">
              <span className="journey-number">02</span>
              <div><h3>Inquire</h3><p>Share your contact details and questions. A JAC Homes representative will review your details.</p></div>
            </article>
            <article className="journey-step">
              <span className="journey-number">03</span>
              <div><h3>Discuss next steps</h3><p>Talk through offers, reservation requirements and sale documentation with the team.</p></div>
            </article>
          </div>
        </div>
      </section>

      <section className="contact-section" id="contact">
        <div className="public-wrap contact-layout">
          <aside className="contact-card">
            <span className="contact-kicker">Get in touch</span>
            <h2>Let’s find your next home.</h2>
            <p>{inquiryKind === 'buyer' ? 'Share your preferred location, budget and property type so our team can help you explore options.' : 'Share your property type, ownership details and location so the broker can review your listing.'}</p>
            <div className="contact-detail"><span className="contact-detail-icon">✦</span><div><b>Buyer process</b><small>New lead · Property reservation · Contract payment schedule</small></div></div>
            <div className="contact-detail"><span className="contact-detail-icon">⌂</span><div><b>JAC Homes Realty</b><small>Property guidance for your next step.</small></div></div>
            <p className="privacy-note"><b>Privacy</b><br />Your contact information is used to handle your property inquiry.</p>
          </aside>

          <div className="inquiry-form-card">
            <div className="form-heading">
              <span className="public-eyebrow">No login required</span>
              <h2>Tell us what you’re looking for.</h2>
              <p>{inquiryKind === 'buyer' ? 'Share what you would like to buy.' : 'Share the property details and owner information.'} The broker will review your inquiry.</p>
            </div>
            <div className="inquiry-kind-switch" role="group" aria-label="Inquiry type">
              <button
                className={inquiryKind === 'buyer' ? 'active' : ''}
                type="button"
                onClick={() => setInquiryKind('buyer')}
              >
                I want to buy
              </button>
              <button
                className={inquiryKind === 'seller' ? 'active' : ''}
                type="button"
                onClick={() => {
                  setInquiryKind('seller');
                  setInquiryProperty(null);
                  setInterest('');
                  setSellerProperties([{ key: 1, name: '', type: '', location: '', askingPrice: '' }]);
                  setNextSellerPropertyKey(2);
                }}
              >
                I want to sell a property
              </button>
            </div>
            {inquiryKind === 'buyer' && inquiryProperty && (
              <div className="selected-property-note">
                <span>PROPERTY SELECTED</span>
                <b>{inquiryProperty.name}</b>
                <button type="button" aria-label="Remove selected property" onClick={() => { setInquiryProperty(null); setInterest(''); }}>×</button>
              </div>
            )}
            <form className="public-inquiry-form" onSubmit={submitInquiry}>
              <label className="public-field">
                <span>FULL NAME <b>*</b></span>
                <input className="form-control" name="name" required maxLength={200} placeholder="Your full name" />
              </label>
              <label className="public-field">
                <span>EMAIL ADDRESS <b>*</b></span>
                <input className="form-control" name="email" type="email" required maxLength={255} placeholder="you@example.com" />
              </label>
              <label className="public-field">
                <span>CONTACT NUMBER <b>*</b></span>
                <input className="form-control" name="phone" type="tel" required maxLength={30} placeholder="09XX XXX XXXX" />
              </label>
              <label className="public-field">
                <span>FACEBOOK NAME</span>
                <input className="form-control" name="facebookName" maxLength={255} placeholder="Name shown on Facebook (optional)" />
              </label>
              {inquiryKind === 'buyer' && (
                <>
              <label className="public-field">
                <span>PROPERTY INTEREST</span>
                <select className="form-select" name="interest" value={interest} onChange={(event) => setInterest(event.target.value)}>
                  <option value="">Choose one</option>
                  <option>House and Lot</option>
                  <option>Condominium</option>
                  <option>Townhouse</option>
                  <option>Residential Lot</option>
                  <option>Not sure yet</option>
                </select>
              </label>
              <label className="public-field">
                <span>PREFERRED LOCATION</span>
                <input className="form-control" name="location" placeholder="City or neighborhood" />
              </label>
              <label className="public-field">
                <span>ESTIMATED BUDGET</span>
                <select className="form-select" name="budget" defaultValue="">
                  <option value="">Still exploring</option>
                  <option>Below ₱3,000,000</option>
                  <option>₱3,000,000 – ₱5,000,000</option>
                  <option>₱5,000,000 – ₱8,000,000</option>
                  <option>₱8,000,000 and above</option>
                </select>
              </label>
                </>
              )}
              {inquiryKind === 'seller' && (
                <>
                  <label className="public-field">
                    <span>PROPERTY OWNER TYPE <b>*</b></span>
                    <select
                      className="form-select"
                      name="propertyOwnerType"
                      value={propertyOwnerType}
                      onChange={(event) => setPropertyOwnerType(event.target.value as 'developer' | 'individual')}
                      required
                    >
                      <option value="developer">Company / developer</option>
                      <option value="individual">Individual / non-developer</option>
                    </select>
                  </label>
                  <label className="public-field">
                    <span>{propertyOwnerType === 'developer' ? 'COMPANY / DEVELOPER NAME' : 'PROPERTY OWNER NAME'} <b>*</b></span>
                    <input className="form-control" name="propertyOwnerName" required maxLength={255} placeholder="Registered owner or company name" />
                  </label>
                  <div className="seller-offers-form public-seller-offers field-wide">
                    <div className="seller-offers-heading">
                      <div><b>PROPERTY OFFERS</b><small>Add one or more properties. A property name and asking price are optional.</small></div>
                      <button className="public-button seller-offer-add" type="button" onClick={() => {
                        setSellerProperties((current) => [...current, { key: nextSellerPropertyKey, name: '', type: '', location: '', askingPrice: '' }]);
                        setNextSellerPropertyKey((current) => current + 1);
                      }} disabled={sellerProperties.length >= 20}>+ Add property</button>
                    </div>
                    {sellerProperties.map((property, index) => (
                      <section className="seller-offer-card" key={property.key}>
                        <div className="seller-offer-card-heading"><b>PROPERTY {index + 1}</b>{sellerProperties.length > 1 && <button type="button" className="seller-offer-remove" onClick={() => setSellerProperties((current) => current.filter((item) => item.key !== property.key))}>Remove</button>}</div>
                        <label className="public-field">
                          <span>PROPERTY NAME <small>(OPTIONAL)</small></span>
                          <input className="form-control" value={property.name} maxLength={255} placeholder="Example: Greenview House" onChange={(event) => setSellerProperties((current) => current.map((item) => item.key === property.key ? { ...item, name: event.target.value } : item))} />
                        </label>
                        <label className="public-field">
                          <span>PROPERTY TYPE <b>*</b></span>
                          <select className="form-select" value={property.type} required onChange={(event) => setSellerProperties((current) => current.map((item) => item.key === property.key ? { ...item, type: event.target.value } : item))}>
                            <option value="">Choose property type</option>
                            <option>House and Lot</option>
                            <option>Condominium</option>
                            <option>Townhouse</option>
                            <option>Residential Lot</option>
                            <option>Commercial Property</option>
                            <option>Other</option>
                          </select>
                        </label>
                        <label className="public-field">
                          <span>PROPERTY LOCATION <b>*</b></span>
                          <input className="form-control" value={property.location} required maxLength={255} placeholder="City, barangay, or address" onChange={(event) => setSellerProperties((current) => current.map((item) => item.key === property.key ? { ...item, location: event.target.value } : item))} />
                        </label>
                        <label className="public-field">
                          <span>EXPECTED SELLING PRICE</span>
                          <input className="form-control" value={property.askingPrice} type="number" min="0" step="0.01" placeholder="Optional" onChange={(event) => setSellerProperties((current) => current.map((item) => item.key === property.key ? { ...item, askingPrice: event.target.value } : item))} />
                        </label>
                      </section>
                    ))}
                  </div>
                </>
              )}
              <label className="public-field field-wide">
                <span>MESSAGE / PROPERTY REFERENCE</span>
                <textarea className="form-control" name="message" rows={4} maxLength={4000} placeholder="Tell us about the property or details you would like to know." />
              </label>
              <div className="form-submit-row field-wide">
                <p>Your lead goes to the broker for review and assignment.</p>
                <button className="public-button" type="submit" disabled={submitting}>
                  {submitting ? 'Sending inquiry…' : 'Send property inquiry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      <footer className="public-footer">
        <div className="public-wrap footer-inner">
          <a href="#home"><Image src="/assets/logo.jpg" alt="JAC Homes Realty" width={447} height={447} /></a>
          <div><b>JAC HOMES REALTY</b><span>Making your dream property a reality.</span></div>
          <nav aria-label="Footer navigation"><a href="#properties">Properties</a><a href="#journey">Buying guide</a><a href="#contact">Contact</a><a href="/login">Staff sign in</a></nav>
          <small>© 2026 JAC Homes Realty. Property details are subject to confirmation.</small>
        </div>
      </footer>

      {selectedProperty && (
        <div className="property-dialog-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedProperty(null);
        }}>
          <section className="property-dialog" role="dialog" aria-modal="true" aria-labelledby="property-dialog-title">
            <div className="property-dialog-top">
              <div><span className="public-eyebrow">{selectedProperty.type} · {selectedProperty.code}</span><h2 id="property-dialog-title">{selectedProperty.name}</h2></div>
              <button className="dialog-close" type="button" aria-label="Close property details" onClick={() => setSelectedProperty(null)}>×</button>
            </div>
            <div className="dialog-visual" style={{ backgroundImage: `url("${selectedProperty.photo}")` }} />
            <div className="dialog-price">{money(selectedProperty.price)}</div>
            <p className="dialog-location">{selectedProperty.city}{selectedProperty.province ? `, ${selectedProperty.province}` : ''}</p>
            <p className="dialog-description">{selectedProperty.description}</p>
            <div className="dialog-facts">
              {selectedProperty.beds > 0 && <span>{selectedProperty.beds} bedrooms</span>}
              {selectedProperty.baths > 0 && <span>{selectedProperty.baths} bathrooms</span>}
              <span>{selectedProperty.area || selectedProperty.lot} sqm</span>
              {selectedProperty.lot > 0 && <span>{selectedProperty.lot} sqm lot</span>}
            </div>
            <p className="dialog-disclaimer">Please ask JAC Homes Realty to verify availability, pricing and listing information.</p>
            <div className="dialog-actions">
              <button className="public-button" type="button" onClick={() => startInquiry(selectedProperty)}>Inquire about this property</button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
