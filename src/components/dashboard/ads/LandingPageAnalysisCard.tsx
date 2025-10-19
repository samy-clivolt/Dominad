"use client";

import React from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { LandingPageAnalysisResult } from "@/lib/dashboard/types";
import {
  Tag,
  Lightbulb,
  Star,
  ShoppingBag,
  Users,
  Phone,
  Target,
  Award,
  Mail,
  MapPin,
  Clock,
  TrendingUp,
} from "lucide-react";

interface LandingPageAnalysisCardProps {
  analysis: LandingPageAnalysisResult;
}

export function LandingPageAnalysisCard({ analysis }: LandingPageAnalysisCardProps) {
  return (
    <Card className="w-full">
      <CardHeader className="p-3 pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <TrendingUp className="h-4 w-4 text-blue-500" />
          Landing Page Analysis
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 p-3 pt-2">
        {/* Promotions Section */}
        {analysis.promotions && analysis.promotions.length > 0 && (
          <>
            <div className="space-y-2">
              <h3 className="text-xs font-semibold flex items-center gap-2">
                <Tag className="h-4 w-4 text-red-500" />
                Active Promotions ({analysis.promotions.length})
              </h3>
              <div className="space-y-2">
                {analysis.promotions.map((promo, index) => (
                  <div key={index} className="p-2 bg-red-50 border border-red-200 rounded-md space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-red-900">{promo.title}</span>
                      {promo.discount && (
                        <Badge className="bg-red-600 text-white text-xs">
                          {promo.discount}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-red-700">{promo.description}</p>
                    <div className="flex gap-2 flex-wrap">
                      {promo.code && (
                        <Badge variant="outline" className="text-xs border-red-300 text-red-700">
                          Code: {promo.code}
                        </Badge>
                      )}
                      {promo.validUntil && (
                        <Badge variant="outline" className="text-xs border-red-300 text-red-700">
                          Until: {promo.validUntil}
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <Separator className="my-2" />
          </>
        )}

        {/* Value Proposition Section */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-yellow-500" />
            Value Proposition
          </h3>
          <div className="space-y-2">
            <div className="p-2 bg-yellow-50 border border-yellow-200 rounded-md">
              <p className="text-sm font-medium text-yellow-900">{analysis.valueProposition.headline}</p>
              {analysis.valueProposition.subheadline && (
                <p className="text-xs text-yellow-700 mt-1">{analysis.valueProposition.subheadline}</p>
              )}
            </div>
            <div className="space-y-1">
              <span className="text-xs font-medium">Unique Selling Points:</span>
              <ul className="list-disc list-inside space-y-1">
                {analysis.valueProposition.uniqueSellingPoints.map((usp, index) => (
                  <li key={index} className="text-xs text-muted-foreground">
                    {usp}
                  </li>
                ))}
              </ul>
            </div>
            {analysis.valueProposition.guarantees && analysis.valueProposition.guarantees.length > 0 && (
              <div className="space-y-1">
                <span className="text-xs font-medium text-green-700">Guarantees:</span>
                <div className="flex flex-wrap gap-1">
                  {analysis.valueProposition.guarantees.map((guarantee, index) => (
                    <Badge key={index} variant="outline" className="text-xs border-green-300 text-green-700">
                      {guarantee}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <Separator className="my-2" />

        {/* Products Section */}
        {analysis.products && analysis.products.length > 0 && (
          <>
            <div className="space-y-2">
              <h3 className="text-xs font-semibold flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-purple-500" />
                Products/Services ({analysis.products.length})
              </h3>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="products">
                  <AccordionTrigger className="text-xs py-2">
                    View All Products
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-2 mt-2">
                      {analysis.products.map((product, index) => (
                        <div key={index} className="p-2 bg-muted/50 rounded-md space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium">{product.name}</span>
                            {product.isNew && (
                              <Badge variant="default" className="text-xs">
                                New
                              </Badge>
                            )}
                            {product.price && (
                              <Badge variant="secondary" className="text-xs ml-auto">
                                {product.price}
                              </Badge>
                            )}
                          </div>
                          {product.description && (
                            <p className="text-xs text-muted-foreground">{product.description}</p>
                          )}
                          {product.category && (
                            <Badge variant="outline" className="text-xs">
                              {product.category}
                            </Badge>
                          )}
                        </div>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>
            <Separator className="my-2" />
          </>
        )}

        {/* Social Proof Section */}
        {analysis.socialProof && (
          <>
            <div className="space-y-2">
              <h3 className="text-xs font-semibold flex items-center gap-2">
                <Award className="h-4 w-4 text-blue-500" />
                Social Proof
              </h3>
              <div className="space-y-2">
                {analysis.socialProof.customerCount && (
                  <div className="flex items-center gap-2">
                    <Users className="h-3 w-3 text-blue-600" />
                    <span className="text-xs font-medium text-blue-700">{analysis.socialProof.customerCount}</span>
                  </div>
                )}

                {analysis.socialProof.testimonials && analysis.socialProof.testimonials.length > 0 && (
                  <Accordion type="single" collapsible className="w-full">
                    <AccordionItem value="testimonials">
                      <AccordionTrigger className="text-xs py-2">
                        <span className="flex items-center gap-2">
                          <Star className="h-3 w-3 text-yellow-500" />
                          Testimonials ({analysis.socialProof.testimonials.length})
                        </span>
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="space-y-2 mt-2">
                          {analysis.socialProof.testimonials.map((testimonial, index) => (
                            <div key={index} className="p-2 bg-blue-50 border border-blue-200 rounded-md space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-medium text-blue-900">{testimonial.author}</span>
                                {testimonial.rating && (
                                  <div className="flex items-center gap-1">
                                    <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                                    <span className="text-xs text-yellow-600">{testimonial.rating}/5</span>
                                  </div>
                                )}
                              </div>
                              <p className="text-xs text-blue-700">{testimonial.content}</p>
                            </div>
                          ))}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                )}

                {analysis.socialProof.certifications && analysis.socialProof.certifications.length > 0 && (
                  <div className="space-y-1">
                    <span className="text-xs font-medium">Certifications:</span>
                    <div className="flex flex-wrap gap-1">
                      {analysis.socialProof.certifications.map((cert, index) => (
                        <Badge key={index} variant="outline" className="text-xs border-blue-300 text-blue-700">
                          {cert}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {analysis.socialProof.trustedByLogos && analysis.socialProof.trustedByLogos.length > 0 && (
                  <div className="space-y-1">
                    <span className="text-xs font-medium">Trusted by:</span>
                    <div className="flex flex-wrap gap-1">
                      {analysis.socialProof.trustedByLogos.map((logo, index) => (
                        <Badge key={index} variant="secondary" className="text-xs">
                          {logo}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <Separator className="my-2" />
          </>
        )}

        {/* Calls to Action Section */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold flex items-center gap-2">
            <Target className="h-4 w-4 text-green-500" />
            Calls to Action ({analysis.callsToAction.length})
          </h3>
          <div className="space-y-2">
            {analysis.callsToAction.map((cta, index) => (
              <div key={index} className="flex items-center gap-2">
                <Badge
                  variant={cta.type === 'primary' ? 'default' : 'secondary'}
                  className="text-xs"
                >
                  {cta.type}
                </Badge>
                <span className="text-xs font-medium">{cta.text}</span>
                {cta.url && (
                  <Badge variant="outline" className="text-xs ml-auto">
                    Link
                  </Badge>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Contact Information Section */}
        {analysis.contactInfo && (
          <>
            <Separator className="my-2" />
            <div className="space-y-2">
              <h3 className="text-xs font-semibold flex items-center gap-2">
                <Phone className="h-4 w-4 text-indigo-500" />
                Contact Information
              </h3>
              <div className="space-y-1">
                {analysis.contactInfo.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">{analysis.contactInfo.email}</span>
                  </div>
                )}
                {analysis.contactInfo.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">{analysis.contactInfo.phone}</span>
                  </div>
                )}
                {analysis.contactInfo.address && (
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">{analysis.contactInfo.address}</span>
                  </div>
                )}
                {analysis.contactInfo.supportHours && (
                  <div className="flex items-center gap-2">
                    <Clock className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">{analysis.contactInfo.supportHours}</span>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
