'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ServiceProviderCard } from '@/components/home/ServiceProviderCard';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, Filter, Ship, Truck, Boxes, Warehouse, FileText, User } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

const SERVICES = [
  { id: 'CFS', label: 'CFS', icon: Ship },
  { id: 'Transport', label: 'TRANSPORT', icon: Truck },
  { id: '3PL', label: '3PL', icon: Boxes },
  { id: 'Warehouse', label: 'WAREHOUSE', icon: Warehouse },
  { id: 'Custom', label: 'CUSTOM', icon: FileText },
];

export default function HomePage() {
  const [providers, setProviders] = useState([]);
  const [filteredProviders, setFilteredProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('title');
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [showRequestDialog, setShowRequestDialog] = useState(false);
  const [selectedService, setSelectedService] = useState('CFS'); // Default to CFS

  // Fetch verified service providers based on selected service
  useEffect(() => {
    async function fetchProviders() {
      try {
        setLoading(true);
        const url = `/api/service-providers?verifiedOnly=true&serviceTitle=${encodeURIComponent(selectedService)}`;
        const response = await fetch(url);
        
        if (!response.ok) {
          throw new Error('Failed to fetch service providers');
        }

        const result = await response.json();
        if (result.success && result.data) {
          setProviders(result.data);
          setFilteredProviders(result.data);
        } else {
          setProviders([]);
          setFilteredProviders([]);
        }
      } catch (error) {
        console.error('Error fetching service providers:', error);
        toast.error('Failed to load service providers');
        setProviders([]);
        setFilteredProviders([]);
      } finally {
        setLoading(false);
      }
    }

    fetchProviders();
  }, [selectedService]);

  // Filter and sort providers
  useEffect(() => {
    let filtered = [...providers];

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(provider => 
        provider.title?.toLowerCase().includes(query) ||
        provider.description?.toLowerCase().includes(query) ||
        provider.location?.toLowerCase().includes(query) ||
        (provider.tags && Array.isArray(provider.tags) && 
          provider.tags.some(tag => tag.toLowerCase().includes(query)))
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'title':
          return (a.title || '').localeCompare(b.title || '');
        case 'rating':
          return (b.rating || 0) - (a.rating || 0);
        case 'location':
          return (a.location || '').localeCompare(b.location || '');
        default:
          return 0;
      }
    });

    setFilteredProviders(filtered);
  }, [providers, searchQuery, sortBy]);

  const handleRequestPrice = (provider) => {
    setSelectedProvider(provider);
    setShowRequestDialog(true);
  };

  const handleViewDetails = (provider) => {
    // Navigate to provider details page or show in a dialog
    toast.info(`View details for ${provider.title}`);
    // You can implement navigation here: router.push(`/providers/${provider.id}`)
  };

  const handleSubmitRequest = () => {
    if (!selectedProvider) return;
    
    toast.success(`Price request sent to ${selectedProvider.title}`);
    setShowRequestDialog(false);
    setSelectedProvider(null);
  };

  const selectedServiceLabel = SERVICES.find(s => s.id === selectedService)?.label || selectedService;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Section */}
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center">
              <Image
                src="/logo.png"
                width={180}
                height={50}
                alt="Link My Logistics"
                className="h-auto"
              />
            </Link>
            <div className="flex items-center gap-4">
              <Button variant="ghost">Dashboard</Button>
              <Button variant="default" className="gap-2">
                <User className="h-4 w-4" />
                Login
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Service Selector Tabs - Clean Design */}
      <div className="bg-white border-b">
        <div className="container mx-auto flex justify-center items-center p-2 px-8 my-8">
          <Tabs value={selectedService} onValueChange={setSelectedService} className="max-w-[800px] shadow-lg shadow-foreground">
            <TabsList className="w-full justify-start bg-transparent h-auto gap-0 border-0 p-6">
              {SERVICES.map((service) => {
                const Icon = service.icon;
                return (
                  <TabsTrigger
                    key={service.id}
                    value={service.id}
                    className="relative px-4 md:px-6 py-3 md:py-4 rounded-none border-0 bg-transparent text-gray-600 hover:text-gray-900 data-[state=active]:text-blue-600 data-[state=active]:bg-transparent data-[state=active]:shadow-none transition-colors duration-200 flex items-center gap-2 border-b-2 border-transparent data-[state=active]:border-blue-600 [&>svg]:h-6 [&>svg]:w-6 md:[&>svg]:h-8 md:[&>svg]:w-8"
                  >
                    <Icon className="h-6 w-6 md:h-8 md:w-8 flex-shrink-0" />
                    <span className="font-medium text-sm md:text-base">{service.label}</span>
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </Tabs>
        </div>
      </div>

      {/* Search and Filter Bar */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder={`Search ${selectedServiceLabel} Service Providers...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Sort By" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="title">Name (A-Z)</SelectItem>
                <SelectItem value="rating">Rating (High to Low)</SelectItem>
                <SelectItem value="location">Location</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" className="w-full sm:w-auto">
              <Filter className="h-4 w-4 mr-2" />
              Filter
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">{selectedServiceLabel} Service Providers</h2>
        </div>
        {loading ? (
          <div className="text-center py-12">
            <p className="text-gray-500">Loading service providers...</p>
          </div>
        ) : filteredProviders.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">
              {searchQuery ? 'No service providers found matching your search.' : 'No verified service providers available.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredProviders.map((provider) => (
              <ServiceProviderCard
                key={provider.id}
                provider={provider}
                onRequestPrice={handleRequestPrice}
                onViewDetails={handleViewDetails}
              />
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-white mt-12">
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <h3 className="font-bold text-lg mb-4">Link My Logistics</h3>
              <p className="text-gray-400 text-sm">
                Connecting you with trusted logistics service providers.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><a href="#" className="hover:text-white">About Us</a></li>
                <li><a href="#" className="hover:text-white">Services</a></li>
                <li><a href="#" className="hover:text-white">Contact</a></li>
                <li><a href="#" className="hover:text-white">How It Works</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Services</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><a href="#" className="hover:text-white">CFS</a></li>
                <li><a href="#" className="hover:text-white">Transport</a></li>
                <li><a href="#" className="hover:text-white">3PL</a></li>
                <li><a href="#" className="hover:text-white">Warehouse</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Contact</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li>Email: info@linkmylogistics.com</li>
                <li>Phone: +91 1234567890</li>
                <li>Mumbai, India</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-sm text-gray-400">
            © 2024 LINK MY LOGISTICS. All rights reserved.
          </div>
        </div>
      </footer>

      {/* Request Price Dialog */}
      <Dialog open={showRequestDialog} onOpenChange={setShowRequestDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Price from {selectedProvider?.title}</DialogTitle>
            <DialogDescription>
              We'll send your price request to {selectedProvider?.title} and they'll contact you soon.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRequestDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmitRequest}>
              Send Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
