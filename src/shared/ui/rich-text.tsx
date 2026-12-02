import { Fragment } from 'react'

export function RichText({ text }: { text: string }) {
  return <>{text.split(/\*\*(.+?)\*\*/gs).map((part, index) => index % 2 ? <strong key={index}>{part}</strong> : <Fragment key={index}>{part}</Fragment>)}</>
}
