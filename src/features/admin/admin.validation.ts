import type { ProductPayload } from './admin.types';

const PRIVATE_PRODUCT_IMAGE_PATH =
  /^\/api\/images\?key=products(?:%2F|\/)[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$/i;

export interface ProductFormValues {
  name: string;
  description: string;
  category: string;
  price: string;
  stock: string;
  imageUrl: string;
  active: boolean;
}

export type ProductFormErrors = Partial<
  Record<Exclude<keyof ProductFormValues, 'active'>, string>
>;

export function validateProductForm(values: ProductFormValues): {
  errors: ProductFormErrors;
  payload: ProductPayload | null;
} {
  const errors: ProductFormErrors = {};

  const name = values.name.trim();
  if (!name) {
    errors.name = 'El nombre del producto es obligatorio.';
  } else if (name.length > 120) {
    errors.name = 'El nombre no puede superar 120 caracteres.';
  }

  const description = values.description.trim();
  if (!description) {
    errors.description = 'La descripción es obligatoria.';
  } else if (description.length > 2000) {
    errors.description = 'La descripción no puede superar 2000 caracteres.';
  }

  const category = values.category.trim();
  if (!category) {
    errors.category = 'La categoría es obligatoria.';
  } else if (category.length > 80) {
    errors.category = 'La categoría no puede superar 80 caracteres.';
  }

  const parsedPrice = Number(values.price);
  if (
    values.price.trim() === '' ||
    !Number.isFinite(parsedPrice) ||
    parsedPrice < 0
  ) {
    errors.price = 'Ingresa un precio válido mayor o igual a 0.';
  }

  const parsedStock = Number(values.stock);
  if (
    values.stock.trim() === '' ||
    !Number.isInteger(parsedStock) ||
    parsedStock < 0
  ) {
    errors.stock = 'Ingresa un stock entero mayor o igual a 0.';
  }

    const trimmedImage = values.imageUrl.trim();
  let normalizedImageUrl: string | null = null;

  if (trimmedImage.length > 0) {
    if (PRIVATE_PRODUCT_IMAGE_PATH.test(trimmedImage)) {
      normalizedImageUrl = trimmedImage;
    } else if (trimmedImage.startsWith('/api/images')) {
      errors.imageUrl = 'La ruta interna de imagen no es válida.';
    } else {
      try {
        const url = new URL(trimmedImage);

        if (url.protocol !== 'http:' && url.protocol !== 'https:') {
          errors.imageUrl = 'La URL debe comenzar por http:// o https://.';
        } else {
          normalizedImageUrl = trimmedImage;
        }
      } catch {
        errors.imageUrl = 'Ingresa una URL válida para la imagen.';
      }
    }
  }

  if (Object.keys(errors).length > 0) {
    return { errors, payload: null };
  }

  return {
    errors,
    payload: {
      name,
      description,
      category,
      price: parsedPrice,
      stock: parsedStock,
      imageUrl: normalizedImageUrl,
      active: values.active,
    },
  };
}
