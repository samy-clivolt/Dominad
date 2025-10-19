'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Loader2, TrendingUp, Target, Shield } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

/**
 * Form validation schema
 */
const formSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  company: z.string().min(2, 'Company name must be at least 2 characters'),
  useCase: z.string().min(10, 'Please describe your use case in at least 10 characters').max(500, 'Use case must be less than 500 characters'),
});

type FormValues = z.infer<typeof formSchema>;

interface PreSignupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProceedToSignup: () => void;
}

/**
 * PreSignupDialog Component
 *
 * Displays an informative dialog before the signup form
 * Captures initial user interest and provides platform benefits
 */
export function PreSignupDialog({
  open,
  onOpenChange,
  onProceedToSignup,
}: PreSignupDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      company: '',
      useCase: '',
    },
  });

  const onSubmit = async (values: FormValues) => {
    setIsSubmitting(true);

    // Store the pre-signup data in sessionStorage for later use
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('preSignupData', JSON.stringify(values));
    }

    // Simulate a small delay for better UX
    await new Promise(resolve => setTimeout(resolve, 500));

    setIsSubmitting(false);
    onOpenChange(false);
    onProceedToSignup();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Unlock Competitive Intelligence</DialogTitle>
          <DialogDescription>
            Join DominAd to discover your competitors&apos; advertising strategies and optimize your campaigns
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Benefits section */}
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <Target className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <p className="font-medium text-sm">Track Competitor Ads</p>
                <p className="text-sm text-muted-foreground">Monitor ads across Google, Meta, and LinkedIn platforms</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <TrendingUp className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <p className="font-medium text-sm">Analyze Performance</p>
                <p className="text-sm text-muted-foreground">Get insights on ad engagement and campaign effectiveness</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Shield className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <p className="font-medium text-sm">Stay Ahead</p>
                <p className="text-sm text-muted-foreground">Receive alerts when competitors launch new campaigns</p>
              </div>
            </div>
          </div>

          {/* Form */}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Your Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="John Doe"
                        {...field}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="company"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Acme Inc."
                        {...field}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="useCase"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>How will you use DominAd?</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="I want to track competitor ads to improve our marketing strategy..."
                        className="resize-none"
                        rows={3}
                        {...field}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter className="flex-col sm:flex-row gap-2">
                <div className="text-sm text-muted-foreground">
                  Already have an account?{' '}
                  <Link
                    href="/login"
                    className="text-primary hover:underline"
                    onClick={() => onOpenChange(false)}
                  >
                    Sign In
                  </Link>
                </div>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Getting Started...
                    </>
                  ) : (
                    'Get Started'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}