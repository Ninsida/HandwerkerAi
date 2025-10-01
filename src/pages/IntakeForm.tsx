import React, { useState } from 'react';
import { useFeatureFlag } from '../hooks/useFeatureFlags';

interface IntakeFormData {
  customer: {
    name: string;
    phone: string;
    email: string;
    address: string;
  };
  request: {
    title: string;
    description: string;
    category: string;
    urgency: 'low' | 'medium' | 'high' | 'urgent';
    preferredDate: string;
  };
}

const IntakeForm: React.FC = () => {
  const [formData, setFormData] = useState<IntakeFormData>({
    customer: {
      name: '',
      phone: '',
      email: '',
      address: ''
    },
    request: {
      title: '',
      description: '',
      category: '',
      urgency: 'medium',
      preferredDate: ''
    }
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Feature flags
  const { enabled: whatsappEnabled } = useFeatureFlag('WHATSAPP_INTEGRATION');
  const { enabled: calendarEnabled } = useFeatureFlag('CALENDAR_INTEGRATION');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/intake', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Fehler beim Senden der Anfrage');
      }

      const result = await response.json();
      setSuccess(true);
      
      // Reset form
      setFormData({
        customer: {
          name: '',
          phone: '',
          email: '',
          address: ''
        },
        request: {
          title: '',
          description: '',
          category: '',
          urgency: 'medium',
          preferredDate: ''
        }
      });

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ein unbekannter Fehler ist aufgetreten');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (section: keyof IntakeFormData, field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value
      }
    }));
  };

  if (success) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-md p-6 text-center">
          <div className="text-green-500 text-6xl mb-4">✓</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Anfrage erfolgreich gesendet!</h2>
          <p className="text-gray-600 mb-4">
            Vielen Dank für Ihre Anfrage. Wir werden uns schnellstmöglich bei Ihnen melden.
          </p>
          {whatsappEnabled && (
            <p className="text-sm text-gray-500">
              Sie erhalten eine Bestätigung per WhatsApp.
            </p>
          )}
          <button
            onClick={() => setSuccess(false)}
            className="mt-4 bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
          >
            Neue Anfrage senden
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Handwerker-Service anfragen</h1>
          <p className="mt-2 text-gray-600">
            Beschreiben Sie Ihr Problem und wir melden uns schnellstmöglich bei Ihnen.
          </p>
        </div>

        <div className="bg-white shadow-md rounded-lg p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Customer Information */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Ihre Kontaktdaten</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="customer-name" className="block text-sm font-medium text-gray-700 mb-1">
                    Name *
                  </label>
                  <input
                    type="text"
                    id="customer-name"
                    data-testid="customer-name"
                    required
                    value={formData.customer.name}
                    onChange={(e) => handleInputChange('customer', 'name', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="customer-phone" className="block text-sm font-medium text-gray-700 mb-1">
                    Telefon *
                  </label>
                  <input
                    type="tel"
                    id="customer-phone"
                    data-testid="customer-phone"
                    required
                    value={formData.customer.phone}
                    onChange={(e) => handleInputChange('customer', 'phone', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="customer-email" className="block text-sm font-medium text-gray-700 mb-1">
                    E-Mail
                  </label>
                  <input
                    type="email"
                    id="customer-email"
                    data-testid="customer-email"
                    value={formData.customer.email}
                    onChange={(e) => handleInputChange('customer', 'email', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="customer-address" className="block text-sm font-medium text-gray-700 mb-1">
                    Adresse
                  </label>
                  <input
                    type="text"
                    id="customer-address"
                    data-testid="customer-address"
                    value={formData.customer.address}
                    onChange={(e) => handleInputChange('customer', 'address', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Request Information */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">Ihre Anfrage</h3>
              <div className="space-y-4">
                <div>
                  <label htmlFor="request-title" className="block text-sm font-medium text-gray-700 mb-1">
                    Titel der Anfrage *
                  </label>
                  <input
                    type="text"
                    id="request-title"
                    data-testid="request-title"
                    required
                    value={formData.request.title}
                    onChange={(e) => handleInputChange('request', 'title', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="z.B. Heizungsreparatur benötigt"
                  />
                </div>
                <div>
                  <label htmlFor="request-category" className="block text-sm font-medium text-gray-700 mb-1">
                    Kategorie
                  </label>
                  <select
                    id="request-category"
                    data-testid="request-category"
                    value={formData.request.category}
                    onChange={(e) => handleInputChange('request', 'category', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Bitte wählen</option>
                    <option value="Heizung">Heizung</option>
                    <option value="Sanitär">Sanitär</option>
                    <option value="Elektrik">Elektrik</option>
                    <option value="Maler">Maler</option>
                    <option value="Tischler">Tischler</option>
                    <option value="Dachdecker">Dachdecker</option>
                    <option value="Sonstiges">Sonstiges</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="request-urgency" className="block text-sm font-medium text-gray-700 mb-1">
                    Dringlichkeit
                  </label>
                  <select
                    id="request-urgency"
                    data-testid="request-urgency"
                    value={formData.request.urgency}
                    onChange={(e) => handleInputChange('request', 'urgency', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="low">Niedrig</option>
                    <option value="medium">Mittel</option>
                    <option value="high">Hoch</option>
                    <option value="urgent">Dringend</option>
                  </select>
                </div>
                {calendarEnabled && (
                  <div>
                    <label htmlFor="request-preferred-date" className="block text-sm font-medium text-gray-700 mb-1">
                      Bevorzugter Termin
                    </label>
                    <input
                      type="datetime-local"
                      id="request-preferred-date"
                      data-testid="request-preferred-date"
                      value={formData.request.preferredDate}
                      onChange={(e) => handleInputChange('request', 'preferredDate', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                )}
                <div>
                  <label htmlFor="request-description" className="block text-sm font-medium text-gray-700 mb-1">
                    Beschreibung *
                  </label>
                  <textarea
                    id="request-description"
                    data-testid="request-description"
                    required
                    rows={4}
                    value={formData.request.description}
                    onChange={(e) => handleInputChange('request', 'description', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Beschreiben Sie Ihr Problem so detailliert wie möglich..."
                  />
                </div>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-md p-4">
                <div className="text-red-800">{error}</div>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                data-testid="submit-request"
                disabled={loading}
                className="bg-blue-500 text-white px-6 py-2 rounded-md hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Wird gesendet...' : 'Anfrage senden'}
              </button>
            </div>
          </form>
        </div>

        {success && (
          <div data-testid="success-message" className="mt-4 bg-green-50 border border-green-200 rounded-md p-4">
            <div className="text-green-800">
              Ihre Anfrage wurde erfolgreich gesendet! Ticket ID: {Date.now()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default IntakeForm;






