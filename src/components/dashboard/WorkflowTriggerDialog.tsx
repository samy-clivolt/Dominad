'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import type { Competitor } from '@/lib/dashboard/types';
import type { WorkflowParameters } from '@/lib/dashboard/workflow';
import { validateGoogleAdvertiserId } from '@/lib/dashboard/workflow';
import { createChildLogger } from '@/lib/logger';

// Create component logger for structured logging
const workflowLogger = createChildLogger({ component: 'WorkflowTriggerDialog' });

/**
 * Props for the WorkflowTriggerDialog component
 */
interface WorkflowTriggerDialogProps {
  /** The competitor for which to trigger the workflow (null when dialog is closed) */
  competitor: Competitor | null;
  /** Whether the dialog is open */
  open: boolean;
  /** Callback when the dialog open state changes */
  onOpenChange: (open: boolean) => void;
  /** Callback when the form is submitted with validated parameters */
  onSubmit: (params: WorkflowParameters) => void;
}

/**
 * Form validation schema using Zod
 * Validates all workflow parameters before submission
 */
const formSchema = z.object({
  competitorName: z.string().min(1, 'Competitor name is required'),
  website: z.string().url('Must be a valid URL'),
  googleAdvertiserId: z
    .string()
    .refine(validateGoogleAdvertiserId, {
      message: 'Invalid Google Advertiser ID format. Expected: AR-XXXXXXXXXX (10 digits) or ARXXXXXXXXXXXXXXXXXXXX (20 digits)',
    }),
});

type FormValues = z.infer<typeof formSchema>;

/**
 * WorkflowTriggerDialog Component
 *
 * Modal dialog for configuring and triggering workflow analysis for a competitor.
 * Displays pre-filled, read-only form fields with competitor data and allows
 * users to review parameters before triggering the workflow.
 *
 * Features:
 * - Pre-filled form fields (read-only for now)
 * - Form validation using Zod and react-hook-form
 * - Loading state during submission
 * - Accessible keyboard navigation and screen reader support
 * - Cancel and submit actions
 *
 * @example
 * ```tsx
 * <WorkflowTriggerDialog
 *   competitor={selectedCompetitor}
 *   open={dialogOpen}
 *   onOpenChange={setDialogOpen}
 *   onSubmit={handleWorkflowSubmit}
 * />
 * ```
 */
export function WorkflowTriggerDialog({
  competitor,
  open,
  onOpenChange,
  onSubmit,
}: WorkflowTriggerDialogProps) {
  const [isLoading, setIsLoading] = React.useState(false);

  // Initialize form with react-hook-form and Zod validation
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      competitorName: '',
      website: '',
      googleAdvertiserId: '',
    },
  });

  // Reset and populate form when competitor changes
  React.useEffect(() => {
    if (competitor) {
      workflowLogger.info('Workflow dialog opened', {
        competitorId: competitor.id,
        competitorName: competitor.name,
      });

      form.reset({
        competitorName: competitor.name,
        website: competitor.website,
        googleAdvertiserId: competitor.googleAdvertiserId,
      });
    }
  }, [competitor, form]);

  /**
   * Handle form submission
   * Validates form data and calls onSubmit callback with parameters
   */
  const handleSubmit = async (values: FormValues) => {
    setIsLoading(true);

    workflowLogger.info('Workflow submission started', {
      competitorName: values.competitorName,
      website: values.website,
    });

    try {
      // Simulate async operation (for future API calls)
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Call the onSubmit callback with validated parameters
      onSubmit({
        competitorName: values.competitorName,
        website: values.website,
        googleAdvertiserId: values.googleAdvertiserId,
      });

      workflowLogger.info('Workflow submitted successfully', {
        competitorName: values.competitorName,
      });

      // Close the dialog
      onOpenChange(false);
    } catch (error) {
      workflowLogger.error('Workflow submission failed', {
        error,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
        competitorName: values.competitorName,
        failedOperation: 'workflow-submission',
      });
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handle dialog cancel/close
   * Resets form and closes dialog
   */
  const handleCancel = () => {
    workflowLogger.info('Workflow dialog cancelled');
    form.reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[525px]">
        <DialogHeader>
          <DialogTitle>New Competitor Analysis</DialogTitle>
          <DialogDescription>
            Review the competitor information below and click &quot;Execute
            Workflow&quot; to start the analysis.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            {/* Competitor Name Field */}
            <FormField
              control={form.control}
              name="competitorName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Competitor Name</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      disabled
                      className="bg-muted"
                      aria-label="Competitor name"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Website Field */}
            <FormField
              control={form.control}
              name="website"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Website</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      disabled
                      className="bg-muted"
                      aria-label="Competitor website"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Google Advertiser ID Field */}
            <FormField
              control={form.control}
              name="googleAdvertiserId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Google Advertiser ID</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      disabled
                      className="bg-muted"
                      aria-label="Google Advertiser ID"
                    />
                  </FormControl>
                  <FormDescription>
                    Format: AR-XXXXXXXXXX (10 digits) or ARXXXXXXXXXXXXXXXXXXXX (20 digits)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Future: Add configurable parameters section here */}
            {/* <div className="pt-4 border-t">
              <h4 className="text-sm font-medium mb-2">Advanced Options</h4>
              <p className="text-sm text-muted-foreground">
                Additional configurable parameters will be available here in future updates.
              </p>
            </div> */}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={handleCancel}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  'Execute Workflow'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
