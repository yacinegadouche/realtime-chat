import { CognitoJwtVerifier } from 'aws-jwt-verify';
import { requiredEnv } from '../config';
import { authorize } from '../realtime/authorize';

// Downloads the user pool's public keys once, then caches them for later invocations.
const verifier = CognitoJwtVerifier.create({
  userPoolId: requiredEnv('USER_POOL_ID'),
  clientId: requiredEnv('USER_POOL_CLIENT_ID'),
  tokenUse: 'access',
});

export const handler = authorize({ verifier });
