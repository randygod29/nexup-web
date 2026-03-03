import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import AvatarUpload from "@/components/AvatarUpload";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Building2,
  Globe,
  Users,
  ShieldCheck,
  Star,
  Briefcase,
  DollarSign,
  Upload,
  Save,
  Loader2,
  CheckCircle,
  AlertTriangle,
  Mail,
  FileText,
  Info
} from "lucide-react";

const industries = [
  { value: "technology", label: "Technology" },
  { value: "finance", label: "Finance" },
  { value: "healthcare", label: "Healthcare" },
  { value: "education", label: "Education" },
  { value: "retail", label: "Retail" },
  { value: "manufacturing", label: "Manufacturing" },
  { value: "media", label: "Media" },
  { value: "consulting", label: "Consulting" },
  { value: "legal", label: "Legal" },
  { value: "other", label: "Other" },
];

const companySizes = [
  { value: "1-10", label: "1-10 employees" },
  { value: "11-50", label: "11-50 employees" },
  { value: "51-200", label: "51-200 employees" },
  { value: "201-500", label: "201-500 employees" },
  { value: "500+", label: "500+ employees" },
];

export default function CompanySettings() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    logo_url: '',
    website: '',
    industry: '',
    size: '',
  });
  const [verificationRequested, setVerificationRequested] = useState(false);

  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ['currentUser'],
    queryFn: () => base44.auth.me(),
  });

  const { data: companies = [], isLoading: companyLoading } = useQuery({
    queryKey: ['myCompany', user?.email],
    queryFn: () => base44.entities.Company.filter({ owner_email: user?.email }),
    enabled: !!user?.email,
  });

  const company = companies[0];

  useEffect(() => {
    if (company) {
      setFormData({
        name: company.name || '',
        description: company.description || '',
        logo_url: company.logo_url || '',
        website: company.website || '',
        industry: company.industry || '',
        size: company.size || '',
      });
    }
  }, [company]);

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      if (company) {
        return base44.entities.Company.update(company.id, data);
      } else {
        return base44.entities.Company.create({
          ...data,
          owner_email: user.email,
          verified: false,
          rating: 0,
          total_reviews: 0,
          total_tasks_posted: 0,
          total_spent: 0,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myCompany'] });
    },
  });

  const requestVerification = () => {
    setVerificationRequested(true);
    // In a real app, this would trigger a verification process
  };

  if (userLoading || companyLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Skeleton className="h-8 w-48 mb-8" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Building2 className="w-16 h-16 text-slate-300 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Inicia sesión para administrar tu empresa</h2>
        <Button onClick={() => base44.auth.redirectToLogin()}>Iniciar Sesión</Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">
          {company ? 'Company Settings' : 'Create Company Profile'}
        </h1>
        <p className="mt-2 text-slate-600">
          {company ? 'Manage your company profile and settings' : 'Set up your company to start posting tasks'}
        </p>
      </div>

      {/* Stats (if company exists) */}
      {company && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="border-slate-200/60">
            <CardContent className="p-4 text-center">
              <div className="flex items-center justify-center gap-1 text-2xl font-bold text-slate-900">
                {company.rating?.toFixed(1) || '0.0'}
                <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
              </div>
              <div className="text-sm text-slate-500">Rating</div>
            </CardContent>
          </Card>
          <Card className="border-slate-200/60">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-slate-900">{company.total_tasks_posted || 0}</div>
              <div className="text-sm text-slate-500">Tasks Posted</div>
            </CardContent>
          </Card>
          <Card className="border-slate-200/60">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-slate-900">{company.total_reviews || 0}</div>
              <div className="text-sm text-slate-500">Reviews</div>
            </CardContent>
          </Card>
          <Card className="border-slate-200/60">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-emerald-600">${company.total_spent || 0}</div>
              <div className="text-sm text-slate-500">Total Spent</div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Main Form */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-slate-200/60">
            <CardHeader>
              <CardTitle>Company Information</CardTitle>
              <CardDescription>Basic details about your company</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Logo */}
              <div className="flex items-center gap-6">
                <AvatarUpload
                  currentUrl={formData.logo_url}
                  onUpload={(url) => setFormData(prev => ({ ...prev, logo_url: url }))}
                  fallback={formData.name?.charAt(0) || 'C'}
                  bucket="logos"
                  folder={user?.email?.replace('@', '_').replace('.', '_')}
                  size="lg"
                  shape="rounded"
                />
                <div>
                  <p className="text-sm font-medium text-slate-700">Logo de la empresa</p>
                  <p className="text-xs text-slate-500 mt-1">JPG, PNG o WebP · Máx. 2MB</p>
                </div>
              </div>

              {/* Name */}
              <div className="space-y-2">
                <Label htmlFor="name">Company Name *</Label>
                <Input
                  id="name"
                  placeholder="Your Company Name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Tell performers about your company..."
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  rows={4}
                />
              </div>

              {/* Website */}
              <div className="space-y-2">
                <Label htmlFor="website">Website</Label>
                <div className="relative">
                  <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    id="website"
                    placeholder="https://yourcompany.com"
                    value={formData.website}
                    onChange={(e) => setFormData(prev => ({ ...prev, website: e.target.value }))}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Industry & Size */}
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Industry</Label>
                  <Select
                    value={formData.industry}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, industry: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select industry" />
                    </SelectTrigger>
                    <SelectContent>
                      {industries.map(ind => (
                        <SelectItem key={ind.value} value={ind.value}>
                          {ind.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Company Size</Label>
                  <Select
                    value={formData.size}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, size: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select size" />
                    </SelectTrigger>
                    <SelectContent>
                      {companySizes.map(size => (
                        <SelectItem key={size.value} value={size.value}>
                          {size.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Save Button */}
              <Button
                onClick={() => saveMutation.mutate(formData)}
                disabled={saveMutation.isPending || !formData.name}
                className="w-full bg-blue-600 hover:bg-blue-700"
              >
                {saveMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    {company ? 'Save Changes' : 'Create Company'}
                  </>
                )}
              </Button>

              {saveMutation.isSuccess && (
                <div className="flex items-center gap-2 text-green-600 text-sm">
                  <CheckCircle className="w-4 h-4" />
                  Changes saved successfully
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Verification Card */}
          <Card className="border-slate-200/60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
                Verification
              </CardTitle>
            </CardHeader>
            <CardContent>
              {company?.verified ? (
                <div className="text-center py-4">
                  <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-3">
                    <CheckCircle className="w-8 h-8 text-green-600" />
                  </div>
                  <p className="font-semibold text-green-700">Verified Company</p>
                  <p className="text-sm text-slate-600 mt-1">
                    Your company is verified and trusted by performers
                  </p>
                </div>
              ) : verificationRequested ? (
                <div className="text-center py-4">
                  <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center mx-auto mb-3">
                    <Loader2 className="w-8 h-8 text-amber-600 animate-spin" />
                  </div>
                  <p className="font-semibold text-amber-700">Verification Pending</p>
                  <p className="text-sm text-slate-600 mt-1">
                    We're reviewing your verification request
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm text-slate-600">
                    Verified companies get a trust badge that increases performer confidence and application rates.
                  </p>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <Mail className="w-4 h-4" />
                      Business email verification
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <FileText className="w-4 h-4" />
                      Document verification
                    </div>
                  </div>
                  <Button 
                    className="w-full" 
                    variant="outline"
                    onClick={requestVerification}
                    disabled={!company}
                  >
                    Request Verification
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Tips Card */}
          <Card className="border-slate-200/60 bg-blue-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-800">
                <Info className="w-5 h-5" />
                Tips
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-blue-700">
              <p>• Complete your profile to attract more performers</p>
              <p>• Add your website for credibility</p>
              <p>• Get verified to build trust</p>
              <p>• Maintain good ratings by approving work fairly</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}