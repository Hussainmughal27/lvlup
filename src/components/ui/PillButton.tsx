import React from 'react';
import { Button } from './Button';

export const PillButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = (props) => (
  <Button full size="lg" {...props} />
);
