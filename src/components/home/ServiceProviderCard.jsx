'use client';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Star, MapPin } from 'lucide-react';
import { Carousel } from '@/components/ui/carousel';
import { PB_URL } from '@/lib/constants';

export function ServiceProviderCard({ provider, onRequestPrice, onViewDetails }) {
  // Get images from files field (can be array or single file)
  const images = provider.files 
    ? (Array.isArray(provider.files) ? provider.files : [provider.files])
    : [];

  // Get rating or default to 5.0
  const rating = provider.rating || 5.0;

  return (
    <Card className="hover:shadow-md transition-shadow duration-200 p-2">
      <div className="flex flex-row">
        {/* Image Section - Left Side */}
        <div className="relative w-[380px] h-[250px] shrink-0 bg-gray-100 pb-10 overflow-hidden">
          {images.length > 0 ? (
            <Carousel className="w-full h-full rounded-none">
              {images.map((file, index) => (
                <div key={index} className="relative w-full h-full">
                  <img
                    src={`${PB_URL}/api/files/service_provider/${provider.id}/${file}`}
                    alt={`${provider.title || provider.id} - Image ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </Carousel>
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gray-200">
              <span className="text-gray-400 text-xs">No Image</span>
            </div>
          )}
        </div>

        {/* Content - Right Side */}
        <div className="flex-1 p-4 flex flex-col justify-between min-w-0">
          <div className="space-y-2">
            {/* Title */}
            <h3 className="font-semibold text-base leading-tight line-clamp-1">{provider.title || provider.id}</h3>

            {/* Location */}
            {provider.location && (
              <div className="flex items-center gap-1 text-sm text-gray-600">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="line-clamp-1">{provider.location}</span>
              </div>
            )}

            {/* Rating */}
            <div className="flex items-center gap-1.5">
              <div className="flex items-center">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`h-3.5 w-3.5 ${
                      i < Math.floor(rating)
                        ? 'fill-yellow-400 text-yellow-400'
                        : 'fill-gray-200 text-gray-200'
                    }`}
                  />
                ))}
              </div>
              <span className="text-sm font-medium">{rating.toFixed(1)}</span>
            </div>

            {/* Description or Tags */}
            {provider.description && (
              <p className="text-sm text-gray-600 line-clamp-2">{provider.description}</p>
            )}
            {!provider.description && provider.tags && Array.isArray(provider.tags) && provider.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {provider.tags.slice(0, 2).map((tag, index) => (
                  <Badge key={index} variant="secondary" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 pt-3">
            <Button
              className="flex"
              onClick={() => onRequestPrice?.(provider)}
            >
              Request Price
            </Button>
            <Button
              className="flex"
              variant="outline"
              onClick={() => onViewDetails?.(provider)}
            >
              View Details
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

