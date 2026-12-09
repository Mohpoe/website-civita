"use client";

import DashboardSnapshots from "@/components/dashboard-snapshots";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { deleteBlobFileAction, deleteProductAction, upsertProductAction } from "@/lib/actions/product";
import { formatRupiah, isSupportedThumbnail, sanitizeFileName } from "@/lib/utils";
import { useFileDrop } from "@/lib/use-file-drop";
import { cn } from "cn";
import { Category, Order, Product, ProductSnapshot } from "@/types/global";
import { columnFilteringFeature, ColumnFiltersState, columnResizingFeature, columnSizingFeature, ColumnSizingState, columnVisibilityFeature, ColumnVisibilityState, createColumnHelper, createFilteredRowModel, createPaginatedRowModel, createSortedRowModel, filterFn_includesString, globalFilteringFeature, rowPaginationFeature, rowSortingFeature, sortFn_alphanumeric, sortFn_text, SortingState, tableFeatures, useTable } from "@tanstack/react-table";
import { uploadPresigned } from "@vercel/blob/client";
import { AlertCircleIcon, BadgeAlertIcon, BadgeCheckIcon, BadgeXIcon, ChevronDownIcon, ChevronFirstIcon, ChevronLastIcon, ChevronLeftIcon, ChevronRightIcon, ChevronsUpDownIcon, ChevronUpIcon, Columns3Icon, DownloadIcon, EyeIcon, FileTextIcon, GhostIcon, ImageIcon, MoreHorizontalIcon, PlusIcon, RefreshCcwIcon, Rows3Icon, SearchIcon, SlidersHorizontalIcon, SquarePenIcon, TagsIcon, Trash2Icon, UploadIcon } from "lucide-react";
import { useActionState, useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogMedia, AlertDialogTitle } from "./ui/alert-dialog";
import { Attachment, AttachmentContent, AttachmentDescription, AttachmentMedia, AttachmentTitle } from "./ui/attachment";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./ui/card";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./ui/dialog";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuPortal, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger } from "./ui/dropdown-menu";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "./ui/field";
import { Input } from "./ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "./ui/input-group";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "./ui/select";
import { Separator } from "./ui/separator";
import { Spinner } from "./ui/spinner";
import { Switch } from "./ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./ui/table";
import { Textarea } from "./ui/textarea";
import { toast } from "./ui/toast";

interface DashboardAdminProps {
  products: Product[];
  categories: Category[];
  orders: Order[];
  snapshots: ProductSnapshot[];
}

const formatBytes = (bytes: number, decimals = 2) => {
  if (!bytes) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

const COLUMN_SIZING_STORAGE_KEY = "civit:admin-products:column-sizing:v2";

// Store kecil di luar React agar lebar kolom yang disimpan di localStorage bisa
// dibaca dengan `useSyncExternalStore` (aman dari hydration mismatch).
const EMPTY_COLUMN_SIZING: ColumnSizingState = {};
let columnSizingSnapshot: ColumnSizingState = EMPTY_COLUMN_SIZING;
let hasLoadedColumnSizing = false;
const columnSizingListeners = new Set<() => void>();

const readColumnSizing = (): ColumnSizingState => {
  if (hasLoadedColumnSizing) return columnSizingSnapshot;
  hasLoadedColumnSizing = true;
  try {
    const raw = window.localStorage.getItem(COLUMN_SIZING_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      columnSizingSnapshot = parsed as ColumnSizingState;
    }
  } catch {
    // Data tersimpan rusak atau localStorage diblokir — pakai lebar default.
  }
  return columnSizingSnapshot;
};

const getColumnSizingSnapshot = () => readColumnSizing();
const getColumnSizingServerSnapshot = () => EMPTY_COLUMN_SIZING;

const subscribeColumnSizing = (listener: () => void) => {
  columnSizingListeners.add(listener);
  return () => {
    columnSizingListeners.delete(listener);
  };
};

const writeColumnSizing = (next: ColumnSizingState) => {
  columnSizingSnapshot = next;
  hasLoadedColumnSizing = true;
  try {
    window.localStorage.setItem(COLUMN_SIZING_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // localStorage bisa diblokir; tabel tetap berfungsi selama sesi ini.
  }
  columnSizingListeners.forEach((listener) => listener());
};

export default function DashboardAdmin({ products, categories, orders, snapshots }: DashboardAdminProps) {
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState("produk");

  // #region CREATE/UPDATE STATES
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [productToUpdate, setProductToUpdate] = useState<Product | null>(null);
  const [upsertState, upsertFormAction, upsertIsPending] = useActionState(upsertProductAction, null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    size: string;
    type: string;
  } | null>(null);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [uploadedFileUrl, setUploadedFileUrl] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const imageFileInputRef = useRef<HTMLInputElement>(null);
  const productFileInputRef = useRef<HTMLInputElement>(null);
  const imageDrop = useFileDrop(imageFileInputRef, {
    multiple: false,
    disabled: upsertIsPending || isUploadingFile,
  });
  const fileDrop = useFileDrop(productFileInputRef, {
    multiple: false,
    disabled: upsertIsPending || isUploadingFile,
  });
  // Form state untuk mempertahankan input saat terjadi error (tidak direset)
  const [formData, setFormData] = useState<{
    title: string;
    slug: string;
    price: string;
    isActive: boolean;
    category: string;
    shortDesc: string;
    longDesc: string;
    features: string;
    fileFormat: string;
    fileSize: string;
  }>({
    title: "",
    slug: "",
    price: "",
    isActive: true,
    category: "",
    shortDesc: "",
    longDesc: "",
    features: "",
    fileFormat: "",
    fileSize: "",
  });
  const [formError, setFormError] = useState<string | null>(null);
  // Lepaskan object URL preview lama supaya memori tidak bocor saat ganti thumbnail/dialog ditutup
  useEffect(() => {
    return () => {
      if (imagePreview?.startsWith("blob:")) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);
  // 1. Trigger untuk Tambah Produk
  const handleCreate = () => {
    setProductToUpdate(null);
    setImagePreview(null);
    setIsDialogOpen(true);
    setSelectedFile(null);
    setUploadedFileUrl(null);
    setUploadProgress(0);
    setFormData({
      title: "",
      slug: "",
      price: "",
      isActive: true,
      category: "",
      shortDesc: "",
      longDesc: "",
      features: "",
      fileFormat: "",
      fileSize: "",
    });
    setFormError(null);
  };
  // 2. Toast Handler
  useEffect(() => {
    if (!upsertState) return;
    if (upsertState.success) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sinkronisasi hasil Server Action ke state dialog, bukan derived state
      setIsDialogOpen(false);
      setImagePreview(null);
      setProductToUpdate(null);
      setFormData({
        title: "",
        slug: "",
        price: "",
        isActive: true,
        category: "",
        shortDesc: "",
        longDesc: "",
        features: "",
        fileFormat: "",
        fileSize: "",
      });
      setFormError(null);
      toast.add({
        type: "success",
        description: upsertState.message,
      });
    } else {
      // Jika error, dialog TIDAK ditutup — biarkan tetap terbuka agar admin bisa memperbaiki input
      setFormError(upsertState.message || "Terjadi kesalahan saat menyimpan produk.");
      toast.add({
        type: "error",
        description: upsertState.message,
        priority: "high",
      });
    }
  }, [upsertState]);

  // 3. Populate form saat dialog dibuka untuk EDIT (reliable via useEffect)
  useEffect(() => {
    if (isDialogOpen && productToUpdate) {
      const existingFileName =
        productToUpdate.file_url?.split("/").pop() || "";
      const existingFormat =
        existingFileName.split(".").pop()?.toUpperCase() || "FILE";

      // eslint-disable-next-line react-hooks/set-state-in-effect -- mengisi form sekali saat dialog edit dibuka
      setFormData({
        title: productToUpdate.title,
        slug: productToUpdate.slug || "",
        price: String(productToUpdate.price),
        isActive: productToUpdate.is_active,
        category: productToUpdate.category_id || "",
        shortDesc: productToUpdate.short_desc || "",
        longDesc: productToUpdate.long_desc || "",
        features: Array.isArray(productToUpdate.features)
          ? productToUpdate.features.join("\n")
          : "",
        fileFormat:
          productToUpdate.file_format ||
          (productToUpdate.file_url ? existingFormat : ""),
        fileSize: productToUpdate.file_size || "",
      });
      setImagePreview(productToUpdate.image_url || null);
      setFormError(null);
      if (productToUpdate.file_url) {
        setSelectedFile({
          name: existingFileName || "file-produk",
          size: productToUpdate.file_size || "Ukuran belum tercatat",
          type: productToUpdate.file_format || existingFormat,
        });
        setUploadedFileUrl(productToUpdate.file_url);
      } else {
        setSelectedFile(null);
        setUploadedFileUrl(null);
      }
    }
  }, [isDialogOpen, productToUpdate]);
  // #endregion CREATE & UPDATE STATES (Tambah & Edit Produk)

  // #region DELETE STATES
  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<string | null>(null);

  const handleDelete = (id: string) => {
    setProductToDelete(id);
    setIsAlertOpen(true);
  };

  const confirmDelete = () => {
    if (!productToDelete) return;

    startTransition(async () => {
      const formData = new FormData();
      formData.append("id", productToDelete);
      const res = await deleteProductAction(formData);

      if (res.success) {
        setIsAlertOpen(false);
        setProductToDelete(null);
        toast.add({
          type: "success",
          description: res.message,
        });
      } else {
        toast.add({
          type: "error",
          description: res.message,
          priority: "high"
        });
      }
    });
  };
  // #endregion

  // #region COLUMN
  // 0. Rekap Statistik Pesanan
  const orderStats = useMemo(() => {
    const stats: Record<string, { success: number; pending: number; failed: number }> = {};
    orders?.forEach(order => {
      if (!order.product_id) return;
      if (!stats[order.product_id]) stats[order.product_id] = { success: 0, pending: 0, failed: 0 };

      // Hitung Success
      if (order.status === "success") stats[order.product_id].success += 1;

      // Hitung Pending (dan Challenge karena belum lunas)
      if (order.status === "pending" || order.status === "challenge") stats[order.product_id].pending += 1;

      // Hitung Semua Jenis Kegagalan
      if (order.status === "expired" || order.status === "failed" || order.status === "canceled") {
        stats[order.product_id].failed += 1;
      }
    });
    return stats;
  }, [orders]);

  // 1. Table Initiation
  const features = tableFeatures({
    rowSortingFeature,
    rowPaginationFeature,
    columnFilteringFeature,
    columnVisibilityFeature,
    columnSizingFeature,
    columnResizingFeature,
    globalFilteringFeature,
    sortedRowModel: createSortedRowModel(),
    paginatedRowModel: createPaginatedRowModel(),
    filteredRowModel: createFilteredRowModel(),
    sortFns: {
      alphanumeric: sortFn_alphanumeric,
      text: sortFn_text,
    },
    filterFns: {
      includesString: filterFn_includesString,
    }
  });

  const columnHelper = createColumnHelper<typeof features, Product>();
  const columns = useMemo(() =>
    columnHelper.columns([
      // 1. Kolom Nomor Urut
      columnHelper.display({
        id: "nomor",
        header: () => <div className="text-center">#</div>,
        cell: ({ row }) => <div className="text-center font-mono text-sm text-muted-foreground">{row.index + 1}</div>,
        enableHiding: false,
        enableResizing: false,
        size: 40,
        minSize: 40,
      }),

      // 2. Kolom ID Produk (Opsional, bisa disembunyikan lewat "Atur Tabel")
      columnHelper.accessor("id", {
        header: "ID Produk",
        cell: (info) => (
          <span
            className="inline-block max-w-full truncate align-middle font-mono text-xs text-muted-foreground bg-muted px-2 py-1 rounded-md"
            title={info.getValue()}
          >
            {info.getValue()}
          </span>
        ),
        enableHiding: true,
        size: 132,
        minSize: 112,
      }),

      // 3. Kolom Nama Produk + Deskripsi Singkat + Thumbnail + Kategori
      columnHelper.accessor("title", {
        id: "informasi_produk",
        header: "Informasi Produk",
        size: 280,
        minSize: 200,
        maxSize: 720,
        cell: ({ row }) => {
          const product = row.original;
          return (
            <div className="flex items-center gap-3">
              {/* Thumbnail Image */}
              <div className="w-12 h-12 rounded-sm bg-muted flex items-center justify-center border shrink-0 overflow-hidden">
                {product.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={product.image_url} alt={product.title} className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon className="w-5 h-5 text-muted-foreground/50" />
                )}
              </div>
              {/* Teks Informasi */}
              <div className="flex flex-col min-w-0 flex-1">
                <span className="font-semibold text-foreground line-clamp-2 break-words leading-snug" title={product.title}>
                  {product.title}
                </span>
                <span className="text-xs text-muted-foreground truncate" title={product.short_desc}>
                  {product.short_desc || "Tidak ada deskripsi"}
                </span>
                <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 font-medium bg-muted/50 border-border w-fit mt-0.5">
                  {product.category?.name || "[Tanpa_kategori]"}
                </Badge>
              </div>
            </div>
          );
        },
      }),

      // 4. Kolom Kategori (Disembunyikan, digunakan untuk filter)
      columnHelper.accessor("category_id", {
        id: "kategori",
        header: "Kategori",
        cell: () => null,
        enableHiding: false,
        filterFn: (row, id, value) => {
          if (!value || value.length === 0) return true;
          return value.includes(row.getValue(id));
        },
      }),

      // 5. Kolom Harga
      columnHelper.accessor("price", {
        id: "harga",
        header: "Harga",
        size: 128,
        minSize: 104,
        cell: (info) => (
          <div className="truncate text-right font-mono text-sm font-medium" title={formatRupiah(info.getValue())}>
            {formatRupiah(info.getValue())}
          </div>
        ),
      }),

      columnHelper.accessor(row => orderStats[row.id]?.success || 0, {
        id: "terjual",
        header: () => <BadgeCheckIcon className="text-success" />,
        size: 64,
        minSize: 56,
        cell: (info) => (
          <div className="flex flex-col text-center">
            <span className="text-xs text-muted-foreground">Laku:</span>
            <span className="font-semibold bg-success/80 rounded-full text-background">{info.getValue() > 0 ? info.getValue() : "--"}</span>
          </div>
        )
      }),

      columnHelper.accessor(row => orderStats[row.id]?.pending || 0, {
        id: "menunggu",
        header: () => <BadgeAlertIcon className="text-warning" />,
        size: 64,
        minSize: 56,
        cell: (info) => (
          <div className="flex flex-col text-center">
            <span className="text-xs text-muted-foreground">Tunda:</span>
            <span className="font-semibold bg-warning/80 rounded-full text-background">{info.getValue() > 0 ? info.getValue() : "--"}</span>
          </div>
        )
      }),

      columnHelper.accessor(row => orderStats[row.id]?.failed || 0, {
        id: "gagal",
        header: () => <BadgeXIcon className="text-destructive" />,
        size: 64,
        minSize: 56,
        cell: (info) => (
          <div className="flex flex-col text-center">
            <span className="text-xs text-muted-foreground">Gagal:</span>
            <span className="font-semibold bg-destructive/80 rounded-full text-background">{info.getValue() > 0 ? info.getValue() : "--"}</span>
          </div>
        )
      }),

      // 6. Kolom Status
      columnHelper.accessor("is_active", {
        id: "status",
        header: "Status",
        size: 108,
        minSize: 96,
        cell: (info) => {
          return info.getValue() ? (
            <Badge variant="secondary" className="whitespace-nowrap">
              <BadgeCheckIcon data-icon="inline-start" className="text-success" /> Aktif
            </Badge>
          ) : (
            <Badge variant="secondary" className="text-muted-foreground whitespace-nowrap">
              <BadgeXIcon data-icon="inline-start" className="text-destructive" /> Nonaktif
            </Badge>
          );
        },
        filterFn: (row, id, value) => {
          if (!value || value.length === 0) return true;
          return value.includes(row.getValue(id));
        },
      }),

      columnHelper.accessor("short_desc", {
        id: "keterangan",
        header: "Keterangan",
      }),

      columnHelper.accessor("long_desc", {
        id: "deskripsi",
        header: "Deskripsi",
      }),

      // 7. Kolom Aksi (Edit & Delete)
      columnHelper.display({
        id: "actions",
        header: () => <div className="text-center">Aksi</div>,
        size: 56,
        minSize: 48,
        enableResizing: false,
        cell: ({ row, table }) => {
          const product = row.original;

          return (
            <div className="flex justify-center">
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button variant="ghost" className="h-8 w-8 p-0 hover:bg-muted" />}>
                  <span className="sr-only">Buka menu aksi</span>
                  <MoreHorizontalIcon className="h-4 w-4 text-muted-foreground" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[160px] rounded-xl border-border shadow-lg">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel>
                      Pilih Menu
                    </DropdownMenuLabel>

                    <DropdownMenuItem onClick={() => {
                      setProductToUpdate(product);
                      setImagePreview(product.image_url || null);
                      setIsDialogOpen(true);
                    }}>
                      <SquarePenIcon />
                      Edit Produk
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onClick={() => window.open(`/api/download?productId=${product.id}`, '_blank')}
                      disabled={!product.file_url}
                    >
                      <DownloadIcon />
                      Unduh Berkas
                    </DropdownMenuItem>

                    <DropdownMenuSeparator />

                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => handleDelete(product.id)}
                      disabled={isPending}
                    >
                      <Trash2Icon />
                      Hapus Produk
                    </DropdownMenuItem>

                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
        enableHiding: false,
      }),
    ]),
    [columnHelper, isPending]
  );
  // #endregion

  // #region TABLE
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibilityState>({
    keterangan: false,
    deskripsi: false,
    kategori: false,
  });
  const columnSizing = useSyncExternalStore(
    subscribeColumnSizing,
    getColumnSizingSnapshot,
    getColumnSizingServerSnapshot
  );

  const handleColumnSizingChange = (updater: ColumnSizingState | ((old: ColumnSizingState) => ColumnSizingState)) => {
    // Selalu hitung dari snapshot terbaru agar drag yang beruntun tidak saling menimpa.
    writeColumnSizing(typeof updater === "function" ? updater(readColumnSizing()) : updater);
  };

  const handleResetColumnSizing = () => {
    writeColumnSizing({});
    toast.add({ type: "success", description: "Lebar kolom dikembalikan ke pengaturan awal." });
  };
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 10,
  });
  const handleResetFilters = () => {
    setGlobalFilter("");
    setSorting([]);
    setColumnFilters([]);
    setColumnVisibility({
      keterangan: false,
      deskripsi: false,
      kategori: false,
    });
    setPagination({
      pageIndex: 0,
      pageSize: 10,
    });
  };

  const table = useTable({
    features,
    columns,
    data: products || [],
    globalFilterFn: "includesString",
    enableColumnResizing: true,
    columnResizeMode: "onChange",
    state: {
      sorting,
      pagination,
      globalFilter,
      columnFilters,
      columnVisibility,
      columnSizing,
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onGlobalFilterChange: setGlobalFilter,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onColumnSizingChange: handleColumnSizingChange,
    autoResetPageIndex: true,
  }, (state) => state);

  // Untuk menu dropdown di atas datatable
  const filteredKategori = (table.getColumn("kategori")?.getFilterValue() as string[]) ?? [];
  const filteredStatusValue = table.getColumn("status")?.getFilterValue() as boolean[] | undefined;
  const filteredStatus = filteredStatusValue !== undefined ? String(filteredStatusValue[0]) : "all";
  // #endregion

  // #region LIST DEFINITION
  const categoryList = useMemo(() => categories?.map((cat) => ({
    label: cat.name,
    value: cat.id
  })), [categories]);
  // #endregion

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
      <TabsList className="w-full mb-4" variant="line">
        <TabsTrigger value="produk" className="flex-1 px-4 py-2">
          Produk Digital
        </TabsTrigger>
        <TabsTrigger value="arsip" className="flex-1 px-4 py-2">
          Arsip Produk
        </TabsTrigger>
      </TabsList>

      <TabsContent value="produk" className="w-full">
        <Card className="shadow-md">
          <CardHeader className="border-b">
            <CardTitle>Kelola Produk</CardTitle>
            <CardDescription>Silakan atur produk digital yang ingin dijual.</CardDescription>
            <CardAction>
              <Button variant="outline" onClick={() => {
                handleCreate();
                setIsDialogOpen(true);
              }}>
                <PlusIcon />
                <span className="hidden md:block">Tambah</span>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between w-full">
              {
                // #region DATATABLE MENU
                <div className="flex flex-row items-center gap-2 w-full lg:w-auto">
                  <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="outline" className="min-h-8 text-sm w-full" />}>
                      <SlidersHorizontalIcon />
                      Atur Tabel
                      <ChevronDownIcon className="size-4 ml-2 opacity-50" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="min-w-64" align="start">
                      <DropdownMenuGroup>
                        <DropdownMenuLabel>Kolom</DropdownMenuLabel>

                        <DropdownMenuSub>
                          <DropdownMenuSubTrigger>
                            <TagsIcon />
                            Kategori
                          </DropdownMenuSubTrigger>
                          <DropdownMenuPortal>
                            <DropdownMenuSubContent>
                              <DropdownMenuGroup>
                                <DropdownMenuLabel>Pilih kategori</DropdownMenuLabel>
                                <DropdownMenuCheckboxItem
                                  checked={filteredKategori.length === categories.length || filteredKategori.length === 0}
                                  onCheckedChange={() => table.getColumn("kategori")?.setFilterValue(undefined)}
                                >
                                  Semua kategori
                                </DropdownMenuCheckboxItem>
                                {categories.map((category) => (
                                  <DropdownMenuCheckboxItem
                                    key={category.id}
                                    checked={filteredKategori.includes(category.id)}
                                    onCheckedChange={(checked) => {
                                      const newFilters = checked
                                        ? [...filteredKategori, category.id]
                                        : filteredKategori.filter((id) => id !== category.id);
                                      table.getColumn("kategori")?.setFilterValue(newFilters.length === 0 || newFilters.length === categories.length ? undefined : newFilters);
                                    }}
                                  >
                                    {category.name}
                                  </DropdownMenuCheckboxItem>
                                ))}
                              </DropdownMenuGroup>
                            </DropdownMenuSubContent>
                          </DropdownMenuPortal>
                        </DropdownMenuSub>

                        <DropdownMenuSub>
                          <DropdownMenuSubTrigger>
                            <EyeIcon />
                            Status
                          </DropdownMenuSubTrigger>
                          <DropdownMenuPortal>
                            <DropdownMenuSubContent>
                              <DropdownMenuLabel>Pilih status produk</DropdownMenuLabel>
                              <DropdownMenuRadioGroup
                                value={filteredStatus}
                                onValueChange={(val) => {
                                  table.getColumn("status")?.setFilterValue(val === "all" ? undefined : [val === "true"]);
                                }}
                              >
                                <DropdownMenuRadioItem value="all">
                                  Semua
                                </DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="true">
                                  Aktif
                                </DropdownMenuRadioItem>
                                <DropdownMenuRadioItem value="false">
                                  Tidak aktif
                                </DropdownMenuRadioItem>
                              </DropdownMenuRadioGroup>
                            </DropdownMenuSubContent>
                          </DropdownMenuPortal>
                        </DropdownMenuSub>

                        <DropdownMenuSeparator />
                        <DropdownMenuLabel>Kolom</DropdownMenuLabel>

                        <DropdownMenuSub>
                          <DropdownMenuSubTrigger>
                            <Columns3Icon />
                            Tampilkan
                          </DropdownMenuSubTrigger>
                          <DropdownMenuPortal>
                            <DropdownMenuSubContent>
                              <DropdownMenuGroup>
                                <DropdownMenuLabel>Tampilkan kolom</DropdownMenuLabel>
                                {table.getAllColumns().filter((col) => col.getCanHide()).map((col) => (
                                  <DropdownMenuCheckboxItem
                                    key={col.id}
                                    className="capitalize"
                                    checked={col.getIsVisible()}
                                    onCheckedChange={(val) => col.toggleVisibility(!!val)}
                                  >
                                    {col.id.replace("_", " ")}
                                  </DropdownMenuCheckboxItem>
                                ))}
                              </DropdownMenuGroup>
                            </DropdownMenuSubContent>
                          </DropdownMenuPortal>
                        </DropdownMenuSub>

                        <DropdownMenuSeparator />
                        <DropdownMenuLabel>Baris</DropdownMenuLabel>

                        <DropdownMenuSub>
                          <DropdownMenuSubTrigger>
                            <Rows3Icon />
                            Tampilkan
                          </DropdownMenuSubTrigger>
                          <DropdownMenuPortal>
                            <DropdownMenuSubContent>
                              <DropdownMenuLabel>Tampilkan baris</DropdownMenuLabel>
                              <DropdownMenuRadioGroup
                                value={
                                  table.state.pagination.pageSize === table.getCoreRowModel().rows.length
                                    ? "all"
                                    : String(table.state.pagination.pageSize)
                                }
                                onValueChange={(val) => {
                                  if (val === "all") {
                                    table.setPageSize(table.getCoreRowModel().rows.length);
                                  } else {
                                    table.setPageSize(Number(val));
                                  }
                                }}
                              >
                                {[10, 20, 50, 100].map((pageSize) => (
                                  <DropdownMenuRadioItem key={pageSize} value={String(pageSize)}>
                                    {pageSize}
                                  </DropdownMenuRadioItem>
                                ))}
                                <DropdownMenuRadioItem value="all">
                                  Semua ({table.getCoreRowModel().rows.length})
                                </DropdownMenuRadioItem>
                              </DropdownMenuRadioGroup>
                            </DropdownMenuSubContent>
                          </DropdownMenuPortal>
                        </DropdownMenuSub>

                        <DropdownMenuSeparator />

                        <DropdownMenuItem onClick={handleResetFilters}>
                          <RefreshCcwIcon />
                          Reset
                        </DropdownMenuItem>

                        <div className="px-2 py-1.5 text-xs leading-snug text-muted-foreground">
                          Tarik garis di tepi header untuk mengubah lebar kolom.
                        </div>

                        <DropdownMenuItem onClick={handleResetColumnSizing}>
                          <Columns3Icon />
                          Reset lebar kolom
                        </DropdownMenuItem>
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                // #endregion
              }
              {
                // #region DATATABLE SEARCH
                <div className="flex items-center justify-between sm:justify-end gap-2 w-full lg:w-auto border-t pt-4 lg:border-none lg:pt-0">
                  <Field className="flex-1 lg:w-64">
                    <InputGroup className="w-full min-h-8">
                      <InputGroupInput
                        className="text-sm!"
                        type="search"
                        placeholder="Pencarian..."
                        autoComplete="off"
                        value={globalFilter ?? ""}
                        onChange={(e) => setGlobalFilter(e.target.value)}
                      />
                      <InputGroupAddon>
                        <SearchIcon className="size-4" />
                      </InputGroupAddon>
                    </InputGroup>
                  </Field>
                </div>
                // #endregion
              }
            </div>

            {
              // #region UPPER PAGINATION
              table.getRowModel().rows?.length > 0 && (
                <>
                  <Separator />
                  <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
                    <div className="text-xs font-medium text-muted-foreground order-2 sm:order-1 text-center sm:text-left">
                      Baris{" "}
                      <span className="font-bold text-foreground">
                        {table.getFilteredRowModel().rows.length > 0
                          ? table.state.pagination.pageIndex * table.state.pagination.pageSize + 1
                          : 0}
                      </span>
                      {" "}s/d{" "}
                      <span className="font-bold text-foreground">
                        {table.state.pagination.pageIndex * table.state.pagination.pageSize +
                          table.getRowModel().rows.length}
                      </span>
                      {" "}dari{" "}
                      <span className="font-bold text-foreground">{table.getFilteredRowModel().rows.length}</span>
                    </div>

                    <div className="flex items-center gap-1.5 order-1 sm:order-2">
                      <Button
                        variant="outline"
                        className="size-8 p-0"
                        onClick={() => table.setPageIndex(0)}
                        disabled={!table.getCanPreviousPage()}
                        title="Halaman Pertama"
                      >
                        <ChevronFirstIcon className="size-4" />
                      </Button>
                      <Button
                        variant="outline"
                        className="size-8 p-0"
                        onClick={() => table.previousPage()}
                        disabled={!table.getCanPreviousPage()}
                        title="Halaman Sebelumnya"
                      >
                        <ChevronLeftIcon className="size-4" />
                      </Button>

                      <div className="flex h-8 items-center justify-center rounded-md border bg-muted/40 px-3 text-xs font-bold tabular-nums">
                        {table.state.pagination.pageIndex + 1} / {table.getPageCount()}
                      </div>

                      <Button
                        variant="outline"
                        className="size-8 p-0"
                        onClick={() => table.nextPage()}
                        disabled={!table.getCanNextPage()}
                        title="Halaman Selanjutnya"
                      >
                        <ChevronRightIcon className="size-4" />
                      </Button>
                      <Button
                        variant="outline"
                        className="size-8 p-0"
                        onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                        disabled={!table.getCanNextPage()}
                        title="Halaman Terakhir"
                      >
                        <ChevronLastIcon className="size-4" />
                      </Button>
                    </div>
                  </div>
                </>
              )
              // #endregion
            }
            {
              // #region DATATABLE
              <div className="overflow-x-auto rounded-lg border">
                <Table
                  className="w-full"
                  style={{ minWidth: table.getTotalSize(), tableLayout: "fixed" }}
                >
                  <TableHeader className="bg-muted">
                    {table.getHeaderGroups().map((headerGroup) => (
                      <TableRow key={headerGroup.id} className="*:border-border [&>:not(:last-child)]:border-r">
                        {headerGroup.headers.map((header) => {
                          const isActions = header.column.id === "actions";
                          const isInfo = header.column.id === "informasi_produk";
                          return (
                            <TableHead
                              key={header.id}
                              onClick={header.column.getToggleSortingHandler()}
                              style={{ width: header.getSize() }}
                              className={`relative ${isActions ? "sticky right-0 bg-muted z-10" : "whitespace-nowrap"} ${isInfo ? "pr-4" : ""}`}
                            >
                              {header.column.getCanSort() ? (
                                <Button variant="ghost" className="p-0 m-0 flex justify-between w-full">
                                  <div className="flex">
                                    {header.isPlaceholder
                                      ? null
                                      : <table.FlexRender header={header} />
                                    }
                                  </div>
                                  <div className="flex">
                                    {header.column.getCanSort() && (
                                      <span className="opacity-40">
                                        {(() => {
                                          const sortState = header.column.getIsSorted();
                                          if (sortState === 'asc') return <ChevronUpIcon />;
                                          if (sortState === 'desc') return <ChevronDownIcon />;
                                          return <ChevronsUpDownIcon />;
                                        })()}
                                      </span>
                                    )}
                                  </div>
                                </Button>
                              ) : header.isPlaceholder
                                ? null
                                : <table.FlexRender header={header} />
                              }

                              {header.column.getCanResize() && (
                                <div
                                  role="separator"
                                  aria-orientation="vertical"
                                  aria-label={`Ubah lebar kolom ${header.column.id.replace(/_/g, " ")}`}
                                  onMouseDown={(event) => {
                                    event.stopPropagation();
                                    header.getResizeHandler()(event);
                                  }}
                                  onTouchStart={(event) => {
                                    event.stopPropagation();
                                    header.getResizeHandler()(event);
                                  }}
                                  onClick={(event) => event.stopPropagation()}
                                  className={`absolute top-0 right-0 z-20 h-full w-1.5 cursor-col-resize touch-none select-none transition-colors hover:bg-primary/60 ${header.column.getIsResizing() ? "bg-primary" : "bg-transparent"}`}
                                />
                              )}
                            </TableHead>
                          );
                        })}
                      </TableRow>
                    ))}
                  </TableHeader>
                  <TableBody>
                    {table.getRowModel().rows.length ? (
                      table.getRowModel().rows.map((row) => (
                        <TableRow key={row.id} className="*:border-border [&>:not(:last-child)]:border-r">
                          {row.getVisibleCells().map((cell) => {
                            const isActions = cell.column.id === "actions";
                            const isInfo = cell.column.id === "informasi_produk";
                            return (
                              <TableCell
                                key={cell.id}
                                className={isActions ? "sticky right-0 z-10 bg-background" : isInfo ? "whitespace-normal" : "whitespace-nowrap"}
                              >
                                <table.FlexRender cell={cell} />
                              </TableCell>
                            );
                          })}
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={table.getVisibleLeafColumns().length} className="text-center">
                          <div className="flex flex-col items-center gap-2 opacity-50 py-10">
                            <GhostIcon className="size-20" />
                            <p className="font-medium italic">Belum ada produk!</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
              // #endregion
            }
          </CardContent>
          {
            // #region LOWER PAGINATION
            table.getRowModel().rows?.length > 0 && (
              <CardFooter>
                <div className="flex w-full flex-col items-center justify-between gap-4 py-1 lg:flex-row lg:gap-8">
                  <div className="order-2 text-xs font-medium lg:order-1 lg:flex-1">
                    <span className="opacity-50">Baris</span>{" "}
                    {table.getFilteredRowModel().rows.length > 0
                      ? table.state.pagination.pageIndex * table.state.pagination.pageSize + 1
                      : 0}
                    {" "}<span className="opacity-50">s/d</span>{" "}
                    {table.state.pagination.pageIndex * table.state.pagination.pageSize + table.getRowModel().rows.length}
                    {" "}<span className="opacity-50">dari</span>{" "}
                    <span className="font-bold">{table.getFilteredRowModel().rows.length}</span>{" "}
                  </div>

                  <div className="order-1 flex items-center gap-1.5 lg:order-2">
                    <Button
                      variant="outline"
                      className="size-8 p-0"
                      onClick={() => table.setPageIndex(0)}
                      disabled={!table.getCanPreviousPage()}
                      title="Halaman Pertama"
                    >
                      <ChevronFirstIcon className="size-4" />
                    </Button>
                    <Button
                      variant="outline"
                      className="size-8 p-0"
                      onClick={() => table.previousPage()}
                      disabled={!table.getCanPreviousPage()}
                      title="Halaman Sebelumnya"
                    >
                      <ChevronLeftIcon className="size-4" />
                    </Button>

                    <div className="flex h-8 items-center justify-center rounded-md border bg-muted/50 px-3 text-xs font-bold sm:hidden">
                      {table.state.pagination.pageIndex + 1} / {table.getPageCount()}
                    </div>

                    <Button
                      variant="outline"
                      className="size-8 p-0"
                      onClick={() => table.nextPage()}
                      disabled={!table.getCanNextPage()}
                      title="Halaman Selanjutnya"
                    >
                      <ChevronRightIcon className="size-4" />
                    </Button>
                    <Button
                      variant="outline"
                      className="size-8 p-0"
                      onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                      disabled={!table.getCanNextPage()}
                      title="Halaman Terakhir"
                    >
                      <ChevronLastIcon className="size-4" />
                    </Button>
                  </div>

                  <div className="order-3 hidden text-right text-xs font-medium lg:block lg:flex-1">
                    <span className="opacity-50">Halaman</span>{" "}
                    <span className="font-bold">{table.state.pagination.pageIndex + 1}</span>{" "}
                    <span className="opacity-50">dari</span>{" "}
                    <span className="font-bold">{table.getPageCount()}</span>
                  </div>
                </div>
              </CardFooter>
            )
            // #endregion
          }
        </Card>
      </TabsContent>

      <TabsContent value="arsip" className="w-full">
        <DashboardSnapshots snapshots={snapshots} />
      </TabsContent>

      {
        // #region UPSERT DIALOG
        <Dialog
          disablePointerDismissal={true}
          open={isDialogOpen}
          modal={isUploadingFile || upsertIsPending}
          onOpenChange={(open) => {
            if (!open && isUploadingFile) {
              toast.add({
                type: "error",
                description: "Harap tunggu, file sedang diunggah!",
                priority: "high"
              });
              return;
            }

            if (!open) {
              // Cek apakah ada file baru yang terlanjur di-upload namun batal disimpan
              if (uploadedFileUrl && uploadedFileUrl !== productToUpdate?.file_url) {
                // Jalankan proses hapus di background tanpa perlu await/memblokir UI
                deleteBlobFileAction(uploadedFileUrl);
              }

              // Reset semua state agar bersih untuk percobaan berikutnya
              setProductToUpdate(null);
              setImagePreview(null);
              setSelectedFile(null);
              setUploadedFileUrl(null);
              setUploadProgress(0);
              setFormData({
                title: "",
                slug: "",
                price: "",
                isActive: true,
                category: "",
                shortDesc: "",
                longDesc: "",
                features: "",
                fileFormat: "",
                fileSize: "",
              });
              setFormError(null);
            }

            setIsDialogOpen(open);
          }}
        >
          <DialogContent
            className="w-full sm:max-w-xl"
            showCloseButton={!isUploadingFile && !upsertIsPending}
          >
            <DialogHeader>
              <DialogTitle>{productToUpdate ? "Edit Produk" : "Tambah Produk Baru"}</DialogTitle>
              <DialogDescription>
                {productToUpdate
                  ? "Ubah detail informasi produk di bawah ini."
                  : "Isi form di bawah ini untuk menambahkan produk baru ke daftar produk."}
              </DialogDescription>
            </DialogHeader>
            <Separator className="py-0" />
            <div className="dialog-scroll -mx-4 max-h-[60vh] overflow-y-auto px-4">
              {/* Satu form untuk Create & Update */}
              <form
                id="productForm"
                action={upsertFormAction}
                autoComplete="off"
                key={productToUpdate ? productToUpdate.id : "new-product-form"}
              >
                {/* Hidden input untuk melempar ID jika mode edit */}
                {productToUpdate && <input type="hidden" name="id" value={productToUpdate.id} />}

                <FieldGroup>
                  {/* Error message ditampilkan di dalam form (bukan hanya toast) */}
                  {formError && (
                    <FieldGroup>
                      <Alert variant="destructive" className="w-full">
                        <AlertCircleIcon />
                        <AlertTitle>Terjadi kesalahan!</AlertTitle>
                        <AlertDescription>{formError}</AlertDescription>
                      </Alert>
                    </FieldGroup>
                  )}

                  {
                    // #region Thumbnail
                    <Field>
                      <FieldLabel htmlFor="imageFile">Gambar Pratinjau Produk <span className="text-destructive">*</span></FieldLabel>
                      <div
                        {...imageDrop.handlers}
                        className={cn(
                          "-m-2 flex items-start gap-4 rounded-lg p-2 transition-colors",
                          imageDrop.isDragging && "bg-sage/25 ring-2 ring-ink/25",
                        )}
                      >
                        <div className={`relative group flex items-center justify-center w-20 h-20 shrink-0 overflow-hidden rounded-xl transition-all ${!imagePreview ? "border-2 border-dashed border-muted-foreground/100" : "border-2 border-muted-foreground"} rounded-xl`}>
                          {imagePreview ? (
                            <img id={`preview-${productToUpdate?.id || "new"}`} src={imagePreview} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <ImageIcon className="w-8 h-8 text-muted-foreground" />
                            </div>
                          )}
                          <Label htmlFor="imageFile" className="absolute flex flex-col gap-2 items-center justify-center text-foreground bg-background/50 backdrop-blur-xs inset-0 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                            <UploadIcon className="w-4 h-4" />
                            Ubah
                          </Label>
                          {imageDrop.isDragging && (
                            <span className="absolute inset-0 flex items-center justify-center bg-paper/90 text-center text-[10px] font-semibold text-ink">
                              Lepaskan
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center gap-2">

                            <Button type="button" variant="secondary" size="sm" onClick={() => imageFileInputRef.current?.click()}>
                              {imageDrop.isDragging
                                ? "Lepaskan file di sini"
                                : imagePreview
                                  ? "Ganti Gambar"
                                  : "Unggah Gambar"}
                            </Button>

                            <input type="hidden" name="oldImageUrl" value={productToUpdate?.image_url} required />
                            <input
                              ref={imageFileInputRef}
                              disabled={upsertIsPending || isUploadingFile}
                              required={!productToUpdate}
                              id="imageFile"
                              name="imageFile"
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/avif"
                              className="sr-only"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  if (!isSupportedThumbnail(file)) {
                                    toast.add({
                                      type: "error",
                                      description: "Format gambar tidak didukung. Gunakan JPG, PNG, WebP, atau AVIF.",
                                      priority: "high",
                                    });
                                    e.target.value = "";
                                    return;
                                  }

                                  if (file.size > 4 * 1024 * 1024) {
                                    toast.add({
                                      type: "error",
                                      description: "Ukuran gambar tidak boleh melebihi 4 MB!",
                                      priority: "high",
                                    });
                                    e.target.value = "";
                                    return;
                                  }

                                  setImagePreview(URL.createObjectURL(file));
                                }
                              }}
                            />

                          </div>
                          <p className="text-xs text-muted-foreground">
                            Rekomendasi rasio 1:1. <br />
                            Format JPG, PNG, WebP, atau AVIF. <br />
                            Ukuran maksimal 4MB.
                          </p>
                        </div>
                      </div>
                    </Field>
                    // #endregion
                  }

                  {
                    // #region Nama Produk
                    <Field>
                      <Label htmlFor="title">Nama Produk <span className="text-destructive">*</span></Label>
                      <Input
                        required
                        id="title"
                        name="title"
                        placeholder="Nama produk"
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        minLength={3}
                        disabled={upsertIsPending || isUploadingFile}
                      />
                    </Field>
                    // #endregion
                  }

                  {
                    // #region Alamat Halaman
                    <Field>
                      <Label htmlFor="slug">
                        Alamat Halaman <span className="text-muted-foreground">· opsional</span>
                      </Label>
                      <Input
                        id="slug"
                        name="slug"
                        placeholder="otomatis-dari-nama-produk"
                        value={formData.slug}
                        onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                        maxLength={120}
                        disabled={upsertIsPending || isUploadingFile}
                      />
                      <FieldDescription className="text-xs">
                        Bagian alamat setelah /produk/. Kosongkan agar dibuat otomatis dari nama produk.
                      </FieldDescription>
                    </Field>
                    // #endregion
                  }

                  {
                    // #region Harga & Status
                    <FieldGroup className="grid md:grid-cols-2 gap-4">
                      <Field>
                        <FieldLabel htmlFor="price">Harga <span className="text-destructive">*</span></FieldLabel>
                        <Input
                          required
                          id="price"
                          name="price"
                          inputMode="numeric"
                          placeholder="Harga Produk"
                          value={formData.price}
                          onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                          min={0}
                          disabled={upsertIsPending || isUploadingFile}
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="isActive">
                          Status Publikasi <span className="text-muted-foreground">· opsional</span>
                        </FieldLabel>
                        <div className="flex items-center space-x-3 h-full">
                          <Switch
                            id="isActive"
                            name="isActive"
                            checked={formData.isActive}
                            onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                            disabled={upsertIsPending || isUploadingFile}
                          />
                          <Label htmlFor="isActive">Aktifkan di toko</Label>
                        </div>
                      </Field>
                    </FieldGroup>
                    // #endregion
                  }

                  {
                    // #region Kategori Produk
                    <Field>
                      <FieldLabel htmlFor="category">Kategori <span className="text-destructive">*</span></FieldLabel>
                      <Select
                        required
                        items={categoryList}
                        name="category"
                        value={formData.category}
                        onValueChange={(val) => setFormData({ ...formData, category: val ?? "" })}
                        disabled={upsertIsPending || isUploadingFile}
                      >
                        <SelectTrigger id="category">
                          <SelectValue placeholder="Pilih kategori" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectLabel>Daftar Kategori</SelectLabel>
                            {categoryList?.map((item) => (
                              <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                    // #endregion
                  }

                  {
                    // #region Short/Long Desc
                    <>
                      <Field>
                        <FieldLabel htmlFor="shortDesc">Deskripsi Singkat <span className="text-destructive">*</span></FieldLabel>
                        <Textarea
                          required
                          id="shortDesc"
                          name="shortDesc"
                          placeholder="Tulis ringkasan singkat (maks. 150 karakter)..."
                          value={formData.shortDesc}
                          onChange={(e) => setFormData({ ...formData, shortDesc: e.target.value })}
                          minLength={10}
                          disabled={upsertIsPending || isUploadingFile}
                        />
                      </Field>

                      <Field>
                        <FieldLabel htmlFor="longDesc">Deskripsi Lengkap <span className="text-destructive">*</span></FieldLabel>
                        <Textarea
                          required
                          id="longDesc"
                          name="longDesc"
                          className="min-h-[120px]"
                          placeholder="Jelaskan detail produk selengkap-lengkapnya di sini..."
                          value={formData.longDesc}
                          onChange={(e) => setFormData({ ...formData, longDesc: e.target.value })}
                          minLength={10}
                          disabled={upsertIsPending || isUploadingFile}
                        />
                      </Field>
                    </>
                    // #endregion
                  }

                  {
                    // #region Fitur
                    <Field>
                      <FieldLabel htmlFor="features">Fitur <span className="text-destructive">*</span></FieldLabel>
                      <Textarea
                        required
                        id="features"
                        name="features"
                        placeholder="Ketik setiap fitur di baris baru (Enter)..."
                        // Konversi array fitur dari DB menjadi string multi-baris
                        value={formData.features}
                        onChange={(e) => setFormData({ ...formData, features: e.target.value })}
                        minLength={1}
                        disabled={upsertIsPending || isUploadingFile}
                      />
                      <FieldDescription className="text-xs">Pisahkan dengan Enter</FieldDescription>
                    </Field>
                    // #endregion
                  }

                  {
                    // #region Upload File
                    <Field>
                      <FieldLabel htmlFor="fileUrl">Berkas Produk Digital <span className="text-destructive">*</span></FieldLabel>

                      {/* Format dan ukuran diisi otomatis dari berkas yang diunggah. */}
                      <input type="hidden" name="fileFormat" value={formData.fileFormat} />
                      <input type="hidden" name="fileSize" value={formData.fileSize} />

                      {(selectedFile || isUploadingFile) && (
                        <Attachment className="mt-3">
                          <AttachmentMedia>
                            {isUploadingFile ? (
                              <Spinner />
                            ) : (
                              <FileTextIcon />
                            )}
                          </AttachmentMedia>
                          <AttachmentContent>
                            <AttachmentTitle>{selectedFile?.name}</AttachmentTitle>
                            <AttachmentDescription>
                              {isUploadingFile ? (
                                <>
                                  Mengunggah · {uploadProgress}%
                                </>
                              ) : (
                                <>
                                  {selectedFile?.type} · {selectedFile?.size}
                                </>
                              )}
                            </AttachmentDescription>
                          </AttachmentContent>
                        </Attachment>
                      )}

                      <Label
                        htmlFor="fileUrl"
                        {...fileDrop.handlers}
                        className={cn(
                          "flex justify-center space-x-4 rounded-md border border-dashed px-6 py-10 transition-all duration-300",
                          isUploadingFile
                            ? "border-input opacity-50 pointer-events-none grayscale"
                            : fileDrop.isDragging
                              ? "border-ink bg-sage/25 ring-2 ring-ink/25"
                              : "border-input cursor-pointer hover:bg-muted-foreground/10",
                        )}
                      >
                        <div className="flex sm:flex-row flex-col items-center gap-3 sm:gap-4 text-center">
                          <UploadIcon
                            aria-hidden={true}
                            className="h-8 w-8 sm:h-6 sm:w-6 text-muted-foreground"
                          />
                          <div className="relative rounded-sm hover:underline hover:underline-offset-4">
                            <span>
                              {fileDrop.isDragging
                                ? "Lepaskan file di sini"
                                : "Seret file ke sini, atau klik untuk memilih"}
                            </span>
                            <div>
                              <Input
                                ref={productFileInputRef}
                                required={!productToUpdate && !selectedFile && !uploadedFileUrl}
                                className="sr-only"
                                id="fileUrl"
                                type="file"
                                disabled={upsertIsPending || isUploadingFile}
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;

                                  // Validasi ukuran file maksimal 50 MB (sama dengan batas di /api/upload)
                                  const MAX_FILE_SIZE = 50 * 1024 * 1024;
                                  if (file.size > MAX_FILE_SIZE) {
                                    toast.add({
                                      type: "error",
                                      description: "Ukuran file terlalu besar. Maksimal 50 MB.",
                                    });
                                    e.target.value = "";
                                    return;
                                  }

                                  if (uploadedFileUrl && uploadedFileUrl !== productToUpdate?.file_url) {
                                    deleteBlobFileAction(uploadedFileUrl); // Jalankan di background
                                  }

                                  const ext = file.name.split('.').pop()?.toUpperCase() || "FILE";
                                  const readableSize = formatBytes(file.size);
                                  setSelectedFile({
                                    name: file.name,
                                    size: readableSize,
                                    type: ext,
                                  });
                                  setFormData((prev) => ({
                                    ...prev,
                                    fileFormat: ext,
                                    fileSize: readableSize,
                                  }));

                                  setIsUploadingFile(true);
                                  setUploadProgress(0);
                                  toast.add({ description: "Memulai proses unggah..." });

                                  try {
                                    // PROSES CLIENT UPLOAD LANGSUNG KE VERCEL
                                    const newBlob = await uploadPresigned(`products/${sanitizeFileName(file.name)}`, file, {
                                      access: "private",
                                      handleUploadUrl: "/api/upload",
                                      onUploadProgress: (progressEvent) => {
                                        const percentage = Math.round((progressEvent.loaded / progressEvent.total) * 100);
                                        setUploadProgress(percentage);
                                      },
                                    });

                                    // Simpan URL yang didapat ke state
                                    setUploadedFileUrl(newBlob.url);

                                    toast.add({ type: "success", description: "File berhasil diunggah!" });
                                  } catch (error) {
                                    console.error(error);
                                    toast.add({ type: "error", description: "Gagal mengunggah file. Coba lagi." });
                                    setSelectedFile(null);
                                    setUploadedFileUrl(null);
                                  } finally {
                                    setIsUploadingFile(false);
                                    e.target.value = "";
                                  }
                                }}
                              />
                            </div>
                          </div>
                          {/* <p className="text-pretty pl-1">untuk di-upload</p> */}
                        </div>
                      </Label>
                      {/* <p className="flex items-center justify-between text-pretty text-muted-foreground text-xs leading-5">
                      Recommended max. size: 10 MB, Accepted file types: XLSX, XLS, CSV.
                    </p> */}

                      <FieldDescription className="text-xs">
                        Format dan ukuran berkas dibaca otomatis dari file yang diunggah.
                      </FieldDescription>

                      <input type="hidden" name="oldFileUrl" value={productToUpdate?.file_url || ""} />
                      <input type="hidden" name="finalFileUrl" value={uploadedFileUrl || ""} />
                    </Field>
                    // #endregion
                  }
                </FieldGroup>
              </form>
            </div>

            <DialogFooter className="pt-4">
              <p className="mr-auto text-[11px] text-muted-foreground">
                <span className="text-destructive">*</span> wajib · opsional boleh dikosongkan
              </p>
              <DialogClose render={<Button variant="outline" />} disabled={upsertIsPending || isUploadingFile}>
                Batal
              </DialogClose>
              <Button form="productForm" type="submit" disabled={upsertIsPending || isUploadingFile}>
                {upsertIsPending ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin"></div>
                    Menyimpan...
                  </div>
                ) : productToUpdate ? (
                  "Simpan Perubahan"
                ) : (
                  "Tambahkan Produk"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        // #endregion
      }
      {
        // #region DELETE ALERT
        <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
          <AlertDialogContent size="sm">
            <AlertDialogHeader>
              <AlertDialogMedia className="bg-destructive/10 text-destructive dark:bg-destructive/20 dark:text-destructive">
                <Trash2Icon />
              </AlertDialogMedia>
              <AlertDialogTitle>Hapus produk?</AlertDialogTitle>
              <AlertDialogDescription>
                Tindakan ini akan menghapus produk serta berkasnya secara permanen dan tidak dapat dipulihkan!<br />
                <span className="text-destructive">Disarankan pilih nonaktifkan produk saja.</span>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel variant="outline" disabled={isPending} onClick={() => setProductToDelete(null)}>Batal</AlertDialogCancel>
              <AlertDialogAction variant="destructive" disabled={isPending} onClick={confirmDelete}>{isPending ? "Menghapus..." : "Hapus"}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        // #endregion
      }
    </Tabs>
  );
}