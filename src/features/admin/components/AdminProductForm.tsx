import { Loader2, Save, X, Upload, ImagePlus } from 'lucide-react';
import {
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';

import type { Product } from '../../../types/Product';
import type { ProductPayload } from '../admin.types';
import { uploadProductImage } from '../../../services/storage/imageUpload.service';

import {
  validateProductForm,
  type ProductFormErrors,
  type ProductFormValues,
} from '../admin.validation';

interface AdminProductFormProps {
  initialProduct?: Product | null;
  submitting: boolean;
  onSubmit: (payload: ProductPayload) => Promise<void>;
  onCancel: () => void;
}

function toInitialValues(product?: Product | null): ProductFormValues {
  return {
    name: product?.name ?? '',
    description: product?.description ?? '',
    category: product?.category ?? '',
    price: product ? String(product.price) : '',
    stock: product ? String(product.stock) : '0',
    imageUrl: product?.imageUrl ?? '',
    active: product?.active ?? true,
  };
}

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function AdminProductForm({
  initialProduct,
  submitting,
  onSubmit,
  onCancel,
}: AdminProductFormProps) {
  const [values, setValues] = useState<ProductFormValues>(() =>
    toInitialValues(initialProduct),
  );

  const [errors, setErrors] = useState<ProductFormErrors>({});
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(
    initialProduct?.imageUrl ?? null,
  );

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const isEditing = Boolean(initialProduct);
  const busy = submitting || uploading;

  // Liberar URLs temporales de las imágenes
  useEffect(() => {
    if (!previewUrl?.startsWith('blob:')) {
      return;
    }

    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  // Manejar cambios en los campos de texto
  const handleTextChange =
    (field: Exclude<keyof ProductFormValues, 'active'>) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const nextValue = event.target.value;

      setValues((prev) => ({ ...prev, [field]: nextValue }));
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    };

  // Manejar selección de imágenes
  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setUploadError('');

    if (!file) {
      return;
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      setUploadError(
        'Formato no permitido. Selecciona JPEG, PNG o WebP.',
      );
      event.target.value = '';
      return;
    }

    if (file.size < 1 || file.size > MAX_FILE_SIZE) {
      setUploadError(
        'La imagen debe pesar como máximo 5 MB.',
      );
      event.target.value = '';
      return;
    }

    setPreviewUrl(URL.createObjectURL(file));
    setSelectedFile(file);
  };

  // Enviar formulario
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const validation = validateProductForm(values);

    if (!validation.payload) {
      setErrors(validation.errors);
      return;
    }

    setUploading(Boolean(selectedFile));
    setUploadError('');

    try {
      let imageUrl = validation.payload.imageUrl;

      if (selectedFile) {
        imageUrl = await uploadProductImage(selectedFile);
      }

      await onSubmit({
        ...validation.payload,
        imageUrl,
      });
    } catch (error) {
      setUploadError(
        error instanceof Error
          ? error.message
          : 'Ocurrió un error al guardar la imagen.',
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-indigo-200 bg-white p-5 shadow-sm sm:p-6"
    >
      {/* Encabezado */}
      <div className="mb-5 flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            {isEditing
              ? `Editar: ${initialProduct?.name}`
              : 'Nuevo producto'}
          </h3>

          <p className="text-xs text-slate-500">
            Completa los datos del catálogo. Los campos con * son obligatorios.
          </p>
        </div>

        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          aria-label="Cerrar formulario de producto"
          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">

        {/* Nombre */}
        <div>
          <label
            htmlFor="admin-product-name"
            className="block text-sm font-medium text-slate-700"
          >
            Nombre *
          </label>

          <input
            id="admin-product-name"
            name="name"
            type="text"
            value={values.name}
            onChange={handleTextChange('name')}
            disabled={busy}
            aria-invalid={Boolean(errors.name)}
            placeholder="Teclado Mecánico RGB"
            className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none disabled:bg-slate-100"
          />

          {errors.name && (
            <p className="mt-1 text-xs font-medium text-rose-600">
              {errors.name}
            </p>
          )}
        </div>

        {/* Categoría */}
        <div>
          <label
            htmlFor="admin-product-category"
            className="block text-sm font-medium text-slate-700"
          >
            Categoría *
          </label>

          <input
            id="admin-product-category"
            name="category"
            type="text"
            value={values.category}
            onChange={handleTextChange('category')}
            disabled={busy}
            aria-invalid={Boolean(errors.category)}
            placeholder="Periféricos"
            className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none disabled:bg-slate-100"
          />

          {errors.category && (
            <p className="mt-1 text-xs font-medium text-rose-600">
              {errors.category}
            </p>
          )}
        </div>

        {/* Precio */}
        <div>
          <label
            htmlFor="admin-product-price"
            className="block text-sm font-medium text-slate-700"
          >
            Precio (COP) *
          </label>

          <input
            id="admin-product-price"
            name="price"
            type="number"
            min="0"
            step="1"
            value={values.price}
            onChange={handleTextChange('price')}
            disabled={busy}
            aria-invalid={Boolean(errors.price)}
            placeholder="250000"
            className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none disabled:bg-slate-100"
          />

          {errors.price && (
            <p className="mt-1 text-xs font-medium text-rose-600">
              {errors.price}
            </p>
          )}
        </div>

        {/* Stock */}
        <div>
          <label
            htmlFor="admin-product-stock"
            className="block text-sm font-medium text-slate-700"
          >
            Stock *
          </label>

          <input
            id="admin-product-stock"
            name="stock"
            type="number"
            min="0"
            step="1"
            value={values.stock}
            onChange={handleTextChange('stock')}
            disabled={busy}
            aria-invalid={Boolean(errors.stock)}
            placeholder="10"
            className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none disabled:bg-slate-100"
          />

          {errors.stock && (
            <p className="mt-1 text-xs font-medium text-rose-600">
              {errors.stock}
            </p>
          )}
        </div>

        {/* Imagen del producto */}
        <div className="sm:col-span-2">
          <label
            htmlFor="admin-product-image-file"
            className="block text-sm font-medium text-slate-700"
          >
            Imagen del producto
          </label>

          <div className="mt-2 flex flex-wrap items-center gap-4">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Vista previa del producto"
                className="h-28 w-28 rounded-xl border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-28 w-28 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50">
                <ImagePlus
                  className="h-8 w-8 text-slate-400"
                  aria-hidden="true"
                />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <label
                htmlFor="admin-product-image-file"
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Seleccionar imagen
              </label>

              <input
                id="admin-product-image-file"
                name="imageFile"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                disabled={busy}
                className="sr-only"
              />

              <p className="mt-2 text-xs text-slate-500">
                Formatos JPEG, PNG o WebP. Máximo 5 MB.
              </p>

              {selectedFile && (
                <p className="mt-1 break-all text-xs text-slate-600">
                  {selectedFile.name}
                </p>
              )}
            </div>
          </div>

          {uploadError && (
            <p
              role="alert"
              className="mt-2 text-xs font-medium text-rose-600"
            >
              {uploadError}
            </p>
          )}
        </div>

        {/* URL externa */}
        <div className="sm:col-span-2">
          <label
            htmlFor="admin-product-image"
            className="block text-sm font-medium text-slate-700"
          >
            O URL externa de imagen (opcional)
          </label>

          <input
            id="admin-product-image"
            name="imageUrl"
            type="url"
            value={values.imageUrl}
            onChange={(event) => {
              setSelectedFile(null);
              handleTextChange('imageUrl')(event);
            }}
            disabled={busy || Boolean(selectedFile)}
            aria-invalid={Boolean(errors.imageUrl)}
            placeholder="https://ejemplo.com/imagen.jpg"
            className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none disabled:bg-slate-100"
          />

          {errors.imageUrl && (
            <p className="mt-1 text-xs font-medium text-rose-600">
              {errors.imageUrl}
            </p>
          )}
        </div>

        {/* Descripción */}
        <div className="sm:col-span-2">
          <label
            htmlFor="admin-product-description"
            className="block text-sm font-medium text-slate-700"
          >
            Descripción *
          </label>

          <textarea
            id="admin-product-description"
            name="description"
            rows={3}
            value={values.description}
            onChange={handleTextChange('description')}
            disabled={busy}
            aria-invalid={Boolean(errors.description)}
            placeholder="Describe las características técnicas principales..."
            className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none disabled:bg-slate-100"
          />

          {errors.description && (
            <p className="mt-1 text-xs font-medium text-rose-600">
              {errors.description}
            </p>
          )}
        </div>

        {/* Estado del producto */}
        <div className="sm:col-span-2">
          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={values.active}
              onChange={(event) =>
                setValues((prev) => ({
                  ...prev,
                  active: event.target.checked,
                }))
              }
              disabled={busy}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />

            <span>Producto activo y visible en el catálogo</span>
          </label>
        </div>
      </div>

      {/* Botones */}
      <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
        >
          Cancelar
        </button>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? (
            <>
              <Loader2
                className="h-4 w-4 animate-spin"
                aria-hidden="true"
              />
              <span>
                {uploading ? 'Subiendo imagen...' : 'Guardando...'}
              </span>
            </>
          ) : (
            <>
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>
                {isEditing ? 'Guardar cambios' : 'Crear producto'}
              </span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}