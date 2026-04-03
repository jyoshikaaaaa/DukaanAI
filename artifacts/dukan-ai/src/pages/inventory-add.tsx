import { useState, useEffect } from "react";
import { useLanguage } from "@/hooks/use-language";
import { useCreateProduct, useUpdateProduct, useGetProduct, getListProductsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft } from "lucide-react";

export default function InventoryAdd() {
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [location, setLocation] = useLocation();
  
  // A crude way to get query params since wouter doesn't have useSearchParams built-in easily for this exact structure without a custom hook
  const searchParams = new URLSearchParams(window.location.search);
  const editId = searchParams.get("id");
  const isEditing = !!editId;

  const [formData, setFormData] = useState({
    name: "",
    nameEn: "",
    category: "general",
    unit: "pieces" as any,
    customUnit: "",
    sellingPrice: "",
    costPrice: "",
    currentStock: "",
    minStockLevel: "5",
    imageUrl: ""
  });

  const { data: productToEdit } = useGetProduct(Number(editId), {
    query: { enabled: isEditing }
  });

  useEffect(() => {
    if (isEditing && productToEdit) {
      setFormData({
        name: productToEdit.name,
        nameEn: productToEdit.nameEn,
        category: productToEdit.category || "general",
        unit: productToEdit.unit,
        customUnit: productToEdit.customUnit || "",
        sellingPrice: productToEdit.sellingPrice.toString(),
        costPrice: productToEdit.costPrice.toString(),
        currentStock: productToEdit.currentStock.toString(),
        minStockLevel: productToEdit.minStockLevel.toString(),
        imageUrl: productToEdit.imageUrl || ""
      });
    }
  }, [isEditing, productToEdit]);

  const createProduct = useCreateProduct({
    mutation: {
      onSuccess: () => {
        toast({ title: "Product added" });
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        setLocation("/inventory");
      }
    }
  });

  const updateProduct = useUpdateProduct({
    mutation: {
      onSuccess: () => {
        toast({ title: "Product updated" });
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        setLocation("/inventory");
      }
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      name: formData.name,
      nameEn: formData.nameEn || formData.name, // Fallback if english name not provided
      category: formData.category,
      unit: formData.unit,
      customUnit: formData.unit === 'custom' ? formData.customUnit : undefined,
      sellingPrice: Number(formData.sellingPrice),
      costPrice: Number(formData.costPrice),
      currentStock: Number(formData.currentStock),
      minStockLevel: Number(formData.minStockLevel),
      imageUrl: formData.imageUrl || undefined
    };

    if (isEditing) {
      updateProduct.mutate({ id: Number(editId), data });
    } else {
      createProduct.mutate({ data });
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  return (
    <div className="p-4 space-y-6 pb-24 bg-card min-h-full">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/inventory")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h2 className="text-xl font-bold tracking-tight">{isEditing ? "Edit Product" : "Add Product"}</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label>Product Name *</Label>
          <Input name="name" value={formData.name} onChange={handleChange} required placeholder="e.g. Parle-G Biscuit" />
        </div>
        
        <div className="space-y-2">
          <Label>English Name (Internal) *</Label>
          <Input name="nameEn" value={formData.nameEn} onChange={handleChange} required placeholder="Parle-G Biscuit" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Selling Price (₹) *</Label>
            <Input type="number" name="sellingPrice" value={formData.sellingPrice} onChange={handleChange} required placeholder="10" />
          </div>
          <div className="space-y-2">
            <Label>Cost Price (₹) *</Label>
            <Input type="number" name="costPrice" value={formData.costPrice} onChange={handleChange} required placeholder="8" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Current Stock *</Label>
            <Input type="number" name="currentStock" value={formData.currentStock} onChange={handleChange} required placeholder="50" />
          </div>
          <div className="space-y-2">
            <Label>Min Stock Alert *</Label>
            <Input type="number" name="minStockLevel" value={formData.minStockLevel} onChange={handleChange} required placeholder="10" />
          </div>
        </div>

        <div className="space-y-2">
          <Label>Unit</Label>
          <Select value={formData.unit} onValueChange={(val) => setFormData(prev => ({...prev, unit: val as any}))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="pieces">Pieces</SelectItem>
              <SelectItem value="packets">Packets</SelectItem>
              <SelectItem value="kg">Kg</SelectItem>
              <SelectItem value="grams">Grams</SelectItem>
              <SelectItem value="litres">Litres</SelectItem>
              <SelectItem value="boxes">Boxes</SelectItem>
              <SelectItem value="trays">Trays</SelectItem>
              <SelectItem value="custom">Custom</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {formData.unit === 'custom' && (
          <div className="space-y-2">
            <Label>Custom Unit Name *</Label>
            <Input name="customUnit" value={formData.customUnit} onChange={handleChange} required placeholder="e.g. Bottles" />
          </div>
        )}

        <div className="space-y-2">
          <Label>Category</Label>
          <Input name="category" value={formData.category} onChange={handleChange} placeholder="e.g. Snacks" />
        </div>

        <div className="space-y-2">
          <Label>Image URL (Optional)</Label>
          <Input name="imageUrl" value={formData.imageUrl} onChange={handleChange} placeholder="https://..." />
        </div>

        <div className="pt-4">
          <Button type="submit" className="w-full h-12 text-lg" disabled={createProduct.isPending || updateProduct.isPending}>
            {isEditing ? "Update Product" : "Save Product"}
          </Button>
        </div>
      </form>
    </div>
  );
}
