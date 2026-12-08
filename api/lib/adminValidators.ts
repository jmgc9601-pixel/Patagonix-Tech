export type AdminOrderStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'cancelled';

export interface AdminProduct {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  imageUrl: string | null;
  stock: number;
  active: boolean;
}

export interface ProductCreateData {
  name: string;
  description: string;
  price: number;
  category: string;
  imageUrl: string | null;
  stock: number;
  active: boolean;
}

export type ProductUpdateData = Partial<ProductCreateData>;

export interface AdminOrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string | null;
}

export interface AdminOrder {
  id: string;
  userId: string;
  userEmail: string | null;
  items: AdminOrderItem[];
  total: number;
  status: AdminOrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string | null;
  updatedAt: string | null;
}

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string };

const VALID_ORDER_STATUSES: ReadonlyArray<AdminOrderStatus> = [
  'pending',
  'processing',
  'completed',
  'cancelled',
];

const MAX_NAME_LENGTH = 120;
const MAX_CATEGORY_LENGTH = 80;
const MAX_DESCRIPTION_LENGTH = 2000;

const PRIVATE_PRODUCT_IMAGE_PATH =
  /^\/api\/images\?key=products(?:%2F|\/)[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateNonEmptyText(
  value: unknown,
  fieldLabel: string,
  maxLength: number,
): ValidationResult<string> {
  if (typeof value !== 'string') {
    return { ok: false, message: `El campo ${fieldLabel} debe ser texto.` };
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return { ok: false, message: `El campo ${fieldLabel} es obligatorio.` };
  }

  if (trimmed.length > maxLength) {
    return {
      ok: false,
      message: `El campo ${fieldLabel} no puede superar ${maxLength} caracteres.`,
    };
  }

  return { ok: true, data: trimmed };
}

function validateImageUrl(value: unknown): ValidationResult<string | null> {
  if (value === null || value === undefined) {
    return { ok: true, data: null };
  }

  if (typeof value !== 'string') {
    return { ok: false, message: 'La URL de imagen no es válida.' };
  }

  const trimmed = value.trim();

  if (trimmed.length === 0) {
    return { ok: true, data: null };
  }

  if (PRIVATE_PRODUCT_IMAGE_PATH.test(trimmed)) {
    return { ok: true, data: trimmed };
  }

  if (trimmed.startsWith('/api/images')) {
    return {
      ok: false,
      message: 'La ruta interna de imagen no es válida.',
    };
  }

  try {
    const parsed = new URL(trimmed);

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        ok: false,
        message: 'La URL de imagen debe usar protocolo http o https.',
      };
    }

    return { ok: true, data: trimmed };
  } catch {
    return {
      ok: false,
      message: 'La URL de imagen no tiene formato válido.',
    };
  }
}

function validatePrice(value: unknown): ValidationResult<number> {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return {
      ok: false,
      message: 'El precio debe ser un número válido mayor o igual a 0.',
    };
  }

  return { ok: true, data: value };
}

function validateStock(value: unknown): ValidationResult<number> {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    return {
      ok: false,
      message: 'El stock debe ser un número entero mayor o igual a 0.',
    };
  }

  return { ok: true, data: value };
}

export function validateCreateProductBody(
  body: unknown,
): ValidationResult<ProductCreateData> {
  if (!isRecord(body)) {
    return { ok: false, message: 'El cuerpo de la solicitud no es válido.' };
  }

  const name = validateNonEmptyText(body.name, 'nombre', MAX_NAME_LENGTH);
  if (!name.ok) return name;

  const description = validateNonEmptyText(
    body.description,
    'descripción',
    MAX_DESCRIPTION_LENGTH,
  );
  if (!description.ok) return description;

  const category = validateNonEmptyText(
    body.category,
    'categoría',
    MAX_CATEGORY_LENGTH,
  );
  if (!category.ok) return category;

  const price = validatePrice(body.price);
  if (!price.ok) return price;

  const stock = validateStock(body.stock);
  if (!stock.ok) return stock;

  const imageUrl = validateImageUrl(body.imageUrl);
  if (!imageUrl.ok) return imageUrl;

  if (body.active !== undefined && typeof body.active !== 'boolean') {
    return { ok: false, message: 'El estado activo debe ser booleano.' };
  }

  return {
    ok: true,
    data: {
      name: name.data,
      description: description.data,
      price: price.data,
      category: category.data,
      imageUrl: imageUrl.data,
      stock: stock.data,
      active: body.active ?? true,
    },
  };
}

export function validateUpdateProductBody(
  body: unknown,
): ValidationResult<ProductUpdateData> {
  if (!isRecord(body)) {
    return { ok: false, message: 'El cuerpo de la solicitud no es válido.' };
  }

  const updates: ProductUpdateData = {};

  if ('name' in body) {
    const name = validateNonEmptyText(body.name, 'nombre', MAX_NAME_LENGTH);
    if (!name.ok) return name;
    updates.name = name.data;
  }

  if ('description' in body) {
    const description = validateNonEmptyText(
      body.description,
      'descripción',
      MAX_DESCRIPTION_LENGTH,
    );
    if (!description.ok) return description;
    updates.description = description.data;
  }

  if ('category' in body) {
    const category = validateNonEmptyText(
      body.category,
      'categoría',
      MAX_CATEGORY_LENGTH,
    );
    if (!category.ok) return category;
    updates.category = category.data;
  }

  if ('price' in body) {
    const price = validatePrice(body.price);
    if (!price.ok) return price;
    updates.price = price.data;
  }

  if ('stock' in body) {
    const stock = validateStock(body.stock);
    if (!stock.ok) return stock;
    updates.stock = stock.data;
  }

  if ('imageUrl' in body) {
    const imageUrl = validateImageUrl(body.imageUrl);
    if (!imageUrl.ok) return imageUrl;
    updates.imageUrl = imageUrl.data;
  }

  if ('active' in body) {
    if (typeof body.active !== 'boolean') {
      return { ok: false, message: 'El estado activo debe ser booleano.' };
    }
    updates.active = body.active;
  }

  if (Object.keys(updates).length === 0) {
    return {
      ok: false,
      message: 'Debes enviar al menos un campo válido para actualizar.',
    };
  }

  return { ok: true, data: updates };
}

export function mapAdminProduct(
  id: string,
  data: Record<string, unknown>,
): AdminProduct {
  return {
    id,
    name: typeof data.name === 'string' ? data.name : '',
    description: typeof data.description === 'string' ? data.description : '',
    price:
      typeof data.price === 'number' && Number.isFinite(data.price)
        ? data.price
        : 0,
    category: typeof data.category === 'string' ? data.category : '',
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : null,
    stock:
      typeof data.stock === 'number' && Number.isInteger(data.stock)
        ? data.stock
        : 0,
    active: data.active === true,
  };
}

export function validateOrderStatusBody(
  body: unknown,
): ValidationResult<AdminOrderStatus> {
  if (!isRecord(body) || typeof body.status !== 'string') {
    return { ok: false, message: 'Debes indicar un estado de pedido válido.' };
  }

  if (!VALID_ORDER_STATUSES.includes(body.status as AdminOrderStatus)) {
    return {
      ok: false,
      message: 'Estado de pedido no permitido.',
    };
  }

  return { ok: true, data: body.status as AdminOrderStatus };
}

function isTimestampLike(value: unknown): value is { toDate: () => Date } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof value.toDate === 'function'
  );
}

export function serializeTimestamp(value: unknown): string | null {
  if (isTimestampLike(value)) {
    return value.toDate().toISOString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  return null;
}

export function mapAdminOrder(
  id: string,
  data: Record<string, unknown>,
): AdminOrder {
  const rawItems = Array.isArray(data.items) ? data.items : [];
  const items: AdminOrderItem[] = rawItems
    .filter(isRecord)
    .map((item) => ({
      productId: typeof item.productId === 'string' ? item.productId : '',
      name: typeof item.name === 'string' ? item.name : 'Producto',
      price:
        typeof item.price === 'number' && Number.isFinite(item.price)
          ? item.price
          : 0,
      quantity:
        typeof item.quantity === 'number' && Number.isInteger(item.quantity)
          ? item.quantity
          : 0,
      imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : null,
    }));

  const status = VALID_ORDER_STATUSES.includes(data.status as AdminOrderStatus)
    ? (data.status as AdminOrderStatus)
    : 'pending';

  return {
    id,
    userId: typeof data.userId === 'string' ? data.userId : '',
    userEmail: typeof data.userEmail === 'string' ? data.userEmail : null,
    items,
    total:
      typeof data.total === 'number' && Number.isFinite(data.total)
        ? data.total
        : 0,
    status,
    paymentMethod:
      typeof data.paymentMethod === 'string' ? data.paymentMethod : 'simulated',
    paymentStatus:
      typeof data.paymentStatus === 'string' ? data.paymentStatus : 'pending',
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
  };
}
