import { Prisma } from '@prisma/client';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../data/prismaClient';
import { EmailAlreadyInUseError } from '../errors/conflict';
import { InvalidCredentialsError } from '../errors/auth';
import { EmailLanguage } from '../emails/emailVerification';
import { sendVerificationCode } from './emailVerificationService';

const JWT_SECRET = process.env.JWT_SECRET as string;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export function generateToken(payload: { id: number; email: string }) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] });
}

/** What sign-up, login and social login return about the account. */
export function authUser(user: { id: number; email: string; name: string; lastName: string; emailVerifiedAt: Date | null }) {
  return { id: user.id, email: user.email, name: user.name, lastName: user.lastName, emailVerified: user.emailVerifiedAt !== null };
}

interface SignUpInput {
  email: string;
  password: string;
  name: string;
  lastName: string;
  lang?: EmailLanguage;
}

export async function signUp({ email, password, name, lastName, lang }: SignUpInput) {
  let user;
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    user = await prisma.user.create({ data: { email, name, lastName, password: hashedPassword } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new EmailAlreadyInUseError();
    }
    throw error;
  }

  // The account exists either way: if the code email fails, the app lets the
  // user ask for another one.
  const verificationEmail = await sendVerificationCode(user.id, lang)
    .then((r) => r.emailStatus)
    .catch((error) => {
      console.error('[signup] verification email failed', error);
      return 'FAILED' as const;
    });

  const token = generateToken({ id: user.id, email: user.email });
  return { token, user: authUser(user), verificationEmail };
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new InvalidCredentialsError();

  const isValid = await bcrypt.compare(password, user.password);
  if (!isValid) throw new InvalidCredentialsError();

  const token = generateToken({ id: user.id, email: user.email });
  return { token, user: authUser(user) };
}
