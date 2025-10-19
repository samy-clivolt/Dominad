import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import {
  Target,
  Package,
  Shield,
  Star,
  Users,
  Mail,
  Phone,
  MapPin,
  Clock,
  Tag,
  Award,
  CheckCircle,
  Sparkles,
} from 'lucide-react';
import type { LandingPageAnalysisResult } from '@/lib/dashboard/types';

interface LandingPageAnalysisResultsProps {
  results: LandingPageAnalysisResult;
}

export function LandingPageAnalysisResults({ results }: LandingPageAnalysisResultsProps) {
  const getCtaVariant = (type: string) => {
    switch (type) {
      case 'primary':
        return 'default';
      case 'secondary':
        return 'secondary';
      case 'trial':
        return 'outline';
      case 'demo':
        return 'outline';
      case 'contact':
        return 'outline';
      default:
        return 'default';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <h3 className="text-2xl font-bold">Landing Page Analysis</h3>
      </div>

      <Separator />

      {/* Promotions Section */}
      {results.promotions && results.promotions.length > 0 && (
        <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-900 dark:bg-amber-950/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Tag className="h-5 w-5" />
              Current Promotions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {results.promotions.map((promo, index) => (
                <Card key={index} className="border-2 bg-background">
                  <CardContent className="pt-6 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-semibold text-base flex-1">{promo.title}</h4>
                      {promo.discount && (
                        <Badge variant="destructive" className="flex-shrink-0">
                          {promo.discount}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{promo.description}</p>
                    {promo.code && (
                      <div className="flex items-center gap-2 p-2 bg-muted rounded text-sm font-mono">
                        <Tag className="h-4 w-4" />
                        <span className="font-semibold">{promo.code}</span>
                      </div>
                    )}
                    {promo.validUntil && (
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        Valid until: {promo.validUntil}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Value Proposition Section */}
      {results.valueProposition && (
        <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-primary/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              Value Proposition
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <h3 className="text-2xl font-bold">{results.valueProposition.headline}</h3>
              {results.valueProposition.subheadline && (
                <p className="text-lg text-muted-foreground">{results.valueProposition.subheadline}</p>
              )}
            </div>

            {results.valueProposition.uniqueSellingPoints &&
              results.valueProposition.uniqueSellingPoints.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-semibold text-sm flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    Unique Selling Points
                  </h4>
                  <ul className="space-y-2">
                    {results.valueProposition.uniqueSellingPoints.map((point, index) => (
                      <li key={index} className="flex items-start gap-3">
                        <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                        <span className="text-sm flex-1">{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

            {results.valueProposition.guarantees && results.valueProposition.guarantees.length > 0 && (
              <div className="space-y-2 mt-4">
                <h4 className="font-semibold text-sm flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  Guarantees
                </h4>
                <ul className="space-y-2">
                  {results.valueProposition.guarantees.map((guarantee, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <Shield className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                      <span className="text-sm flex-1">{guarantee}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Products Section */}
      {results.products && results.products.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Products & Services
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {results.products.map((product, index) => (
                <Card key={index} className="border-2">
                  <CardContent className="pt-6 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-semibold text-base flex-1">{product.name}</h4>
                      {product.isNew && (
                        <Badge variant="secondary" className="flex-shrink-0">
                          New
                        </Badge>
                      )}
                    </div>
                    {product.description && (
                      <p className="text-sm text-muted-foreground">{product.description}</p>
                    )}
                    {product.category && (
                      <Badge variant="outline" className="text-xs">
                        {product.category}
                      </Badge>
                    )}
                    {product.price && (
                      <p className="text-lg font-bold text-primary">{product.price}</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Social Proof Section */}
      {results.socialProof && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Social Proof
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Customer Count */}
            {results.socialProof.customerCount && (
              <div className="text-center p-4 bg-muted rounded-lg">
                <p className="text-3xl font-bold text-primary">{results.socialProof.customerCount}</p>
                <p className="text-sm text-muted-foreground mt-1">Happy Customers</p>
              </div>
            )}

            {/* Testimonials */}
            {results.socialProof.testimonials && results.socialProof.testimonials.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-semibold text-sm">Customer Testimonials</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {results.socialProof.testimonials.map((testimonial, index) => (
                    <Card key={index} className="border-2">
                      <CardContent className="pt-6 space-y-3">
                        {testimonial.rating && (
                          <div className="flex items-center gap-1">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`h-4 w-4 ${
                                  i < testimonial.rating!
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-gray-300'
                                }`}
                              />
                            ))}
                          </div>
                        )}
                        <p className="text-sm italic text-muted-foreground">&ldquo;{testimonial.content}&rdquo;</p>
                        <p className="text-xs font-semibold">— {testimonial.author}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Trusted By Logos */}
            {results.socialProof.trustedByLogos && results.socialProof.trustedByLogos.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-semibold text-sm">Trusted By</h4>
                <div className="flex flex-wrap gap-2">
                  {results.socialProof.trustedByLogos.map((logo, index) => (
                    <Badge key={index} variant="outline" className="text-xs">
                      {logo}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Certifications */}
            {results.socialProof.certifications && results.socialProof.certifications.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-semibold text-sm flex items-center gap-2">
                  <Award className="h-4 w-4" />
                  Certifications & Awards
                </h4>
                <div className="flex flex-wrap gap-2">
                  {results.socialProof.certifications.map((cert, index) => (
                    <Badge key={index} variant="secondary" className="text-xs">
                      <Award className="h-3 w-3 mr-1" />
                      {cert}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Calls to Action Section */}
      {results.callsToAction && results.callsToAction.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Calls to Action
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {results.callsToAction.map((cta, index) => (
                <Card key={index} className="border-2">
                  <CardContent className="pt-6 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-semibold text-base flex-1">{cta.text}</h4>
                      <Badge variant={getCtaVariant(cta.type)} className="flex-shrink-0">
                        {cta.type}
                      </Badge>
                    </div>
                    {cta.url && (
                      <p className="text-xs text-muted-foreground font-mono truncate">{cta.url}</p>
                    )}
                    <Button variant={getCtaVariant(cta.type)} className="w-full" disabled>
                      {cta.text}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Contact Info Section */}
      {results.contactInfo && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Contact Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {results.contactInfo.email && (
                <div className="flex items-start gap-3 p-3 bg-muted rounded-lg">
                  <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">Email</p>
                    <p className="text-sm font-medium">{results.contactInfo.email}</p>
                  </div>
                </div>
              )}

              {results.contactInfo.phone && (
                <div className="flex items-start gap-3 p-3 bg-muted rounded-lg">
                  <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">Phone</p>
                    <p className="text-sm font-medium">{results.contactInfo.phone}</p>
                  </div>
                </div>
              )}

              {results.contactInfo.address && (
                <div className="flex items-start gap-3 p-3 bg-muted rounded-lg">
                  <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">Address</p>
                    <p className="text-sm font-medium">{results.contactInfo.address}</p>
                  </div>
                </div>
              )}

              {results.contactInfo.supportHours && (
                <div className="flex items-start gap-3 p-3 bg-muted rounded-lg">
                  <Clock className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground">Support Hours</p>
                    <p className="text-sm font-medium">{results.contactInfo.supportHours}</p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
