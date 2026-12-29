import { Component, type ReactNode } from 'react'
import { withTranslation, type WithTranslation } from 'react-i18next'
import { Empty } from './shared'
import { Button } from './ui/button'

/** Keeps the header, menu and footer usable when one page fails. It resets when the address changes. */
class Boundary extends Component<WithTranslation & { at: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidUpdate(before: { at: string }) { if (this.state.failed && before.at !== this.props.at) this.setState({ failed: false }) }
  render() {
    const { t, children } = this.props
    if (!this.state.failed) return children
    return <div className="page"><h1 className="sr-only">{t('common.error')}</h1><Empty title={t('common.error')} body={t('common.errorBody')} action={<Button onClick={() => window.location.reload()}>{t('common.reload')}</Button>} /></div>
  }
}
export const ErrorBoundary = withTranslation()(Boundary)
