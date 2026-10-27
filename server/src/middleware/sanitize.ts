import { Request, Response, NextFunction } from "express";

const clean = (obj: any): any => {
  if (Array.isArray(obj)) {
    return obj.map(clean);
  }
  if (obj !== null && typeof obj === "object") {
    const newObj: any = {};
    for (const key in obj) {
      // Выкидываем только опасные ключи ($ или точка), как это делает mongo-sanitize
      if (key.startsWith("$") || key.includes(".")) {
        continue;
      }
      newObj[key] = clean(obj[key]);
    }
    return newObj;
  }
  // Строки и числа возвращаем как есть, не трогая \n и пробелы!
  return obj;
};

export const sanitizeMiddleware = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  // В Express 5 req.query нельзя изменять, поэтому чистим только body
  if (req.body && typeof req.body === "object") {
    req.body = clean(req.body);
  }
  next();
};
